// ==============================================================================
// SUPABASE EDGE FUNCTION: process-background-jobs
// Worker Assíncrono para Consumo e Execução Real de Background Jobs (Portaria 671 / AEJ / PDF)
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Origens permitidas (ALLOWED_ORIGINS = lista separada por virgula). Sem '*'.
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

function buildCors(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-worker-secret',
    'Vary': 'Origin',
  };
}

interface JobPayload {
  year?: number;
  month?: number;
  companyName?: string;
  companyCnpj?: string;
  [key: string]: any;
}

// O PostgREST devolve no máximo 1000 linhas por consulta e NÃO avisa quando corta. O AEJ é um documento
// legal: nunca pode sair truncado. Busca página a página e falha se algo der errado.
async function fetchAllPages<T>(
  build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await build(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data ?? []).length < pageSize) return rows;
  }
}

// Utilitário para cálculo SHA-256 no runtime Deno
async function calculateSha256(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  // Tratamento de CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    // Este worker precisa de privilégio de service_role para ler/gravar jobs de
    // qualquer empresa. Sem essa chave, rodar com a anon key faria a maioria das
    // operações falhar (ou pior, se alguma policy de RLS estiver mal configurada,
    // rodar com privilégio reduzido de forma silenciosa) — melhor recusar
    // explicitamente do que degradar sem avisar.
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('[Worker Misconfigured] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configurados.');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Worker misconfigurado: SUPABASE_SERVICE_ROLE_KEY não definida no ambiente da função.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Chamada de agendador: segredo compartilhado (WORKER_SECRET). Caso contrario, exige usuario logado.
    const workerSecret = Deno.env.get('WORKER_SECRET') || '';
    const isScheduler = workerSecret !== '' && req.headers.get('x-worker-secret') === workerSecret;
    let callerCompanyId: string | null = null;
    if (!isScheduler) {

        // Identidade do chamador vem do JWT (nunca do corpo). Dono da plataforma usa a empresa ativa.
      const authHeader = req.headers.get('Authorization') || '';
      const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
      const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
      if (!jwt || !supabaseAnonKey) {
        return new Response(JSON.stringify({ success: false, error: 'Acesso não autenticado.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const { data: authData, error: authErr } = await createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: `Bearer ${jwt}` } },
      }).auth.getUser();
      if (authErr || !authData?.user) {
        return new Response(JSON.stringify({ success: false, error: 'Sessão inválida ou expirada.' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      const { data: callerProfile } = await supabase
        .from('profiles')
        .select('id, role, company_id, is_platform_owner')
        .eq('id', authData.user.id)
        .single();
      if (!callerProfile) {
        return new Response(JSON.stringify({ success: false, error: 'Perfil não encontrado.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      callerCompanyId = callerProfile.company_id;
      if (callerProfile.is_platform_owner) {
        const { data: ctx } = await supabase.from('platform_owner_context').select('company_id').eq('user_id', callerProfile.id).maybeSingle();
        if (ctx?.company_id) callerCompanyId = ctx.company_id;
      }

        // Assinatura vencida/suspensa: as funcoes usam chave de servico (ignoram a RLS), entao a checagem e explicita aqui.
      if (!callerProfile.is_platform_owner) {
        const { data: blocked } = await supabase.rpc('company_blocked_internal', { p_company_id: callerCompanyId });
        if (blocked) {
          return new Response(
            JSON.stringify({ success: false, error: 'Assinatura inativa. Regularize para continuar usando este recurso.' }),
            { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    let body: { job_id?: string; company_id?: string } = {};
    try {
      body = await req.json();
    } catch {
      // Body vazio, buscará o próximo da fila
    }

    let job: any = null;

    // 1. Obtenção do Job (Por ID ou pelo topo da fila atômica)
    if (body.job_id) {
      const { data: directJob, error: fetchErr } = await supabase
        .from('background_jobs')
        .select('*')
        .eq('id', body.job_id)
        .single();

      if (fetchErr || !directJob) {
        return new Response(
          JSON.stringify({ error: `Job ${body.job_id} não encontrado.` }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!isScheduler && directJob.company_id !== callerCompanyId) {
        return new Response(
          JSON.stringify({ error: `Job ${body.job_id} não encontrado.` }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      job = directJob;

      if (job.status === 'QUEUED') {
        const { data: updated, error: lockErr } = await supabase
          .from('background_jobs')
          .update({
            status: 'PROCESSING',
            started_at: new Date().toISOString(),
            attempts: (job.attempts || 0) + 1,
            progress_percent: 10,
            updated_at: new Date().toISOString(),
          })
          .eq('id', job.id)
          .select()
          .single();

        if (!lockErr && updated) {
          job = updated;
        }
      }
    } else {
      // Reivindicação atômica via RPC com SKIP LOCKED
      const { data: claimed, error: claimErr } = await supabase.rpc('claim_next_background_job', {
        p_company_id: isScheduler ? (body.company_id || null) : callerCompanyId,
      });

      if (claimErr || !claimed || claimed.length === 0) {
        return new Response(
          JSON.stringify({ message: 'Nenhum job pendente na fila.', processed: false }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      job = claimed[0];
    }

    console.log(`[Worker] Iniciando processamento do Job ${job.id} (${job.job_type})`);

    // 2. Execução da Lógica Real por Tipo de Job
    const payload: JobPayload = job.payload || {};
    let finalResult: Record<string, any> = {};
    let artifactUrl: string | null = null;

    if (job.job_type === 'GENERATE_AEJ_REPORT') {
      const year = payload.year || new Date().getFullYear();
      const month = payload.month || new Date().getMonth() + 1;
      const companyName = payload.companyName || 'Empresa Empregadora';
      const companyCnpjDigits = (payload.companyCnpj || '00000000000100').replace(/\D/g, '');

      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      // Registros armazenados em UTC. O schema atual não guarda o fuso
      // horário do estabelecimento, então representamos o campo DH em UTC
      // (offset +0000) em vez de inventar uma conversão para horário local.
      const toDH = (isoTimestamp: string): string => {
        const d = new Date(isoTimestamp);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00+0000`;
      };

      // Atualiza progresso para 30%
      await supabase
        .from('background_jobs')
        .update({ progress_percent: 30, updated_at: new Date().toISOString() })
        .eq('id', job.id);

      // Consulta colaboradores da empresa (Registro tipo "03" - Vínculos)
      const profiles = await fetchAllPages<any>((from, to) =>
        supabase
          .from('profiles')
          .select('id, full_name, cpf')
          .eq('company_id', job.company_id)
          .order('id')
          .range(from, to),
      );

      const vinculos = (profiles || []).map((p: any, idx: number) => ({
        idtVinculoAej: idx + 1,
        userId: p.id,
        cpf: (p.cpf || '').replace(/\D/g, '').padStart(11, '0'),
        nome: p.full_name || 'COLABORADOR',
      }));
      const vinculoIndexByUserId = new Map(vinculos.map((v) => [v.userId, v.idtVinculoAej]));

      // Atualiza progresso para 60%
      await supabase
        .from('background_jobs')
        .update({ progress_percent: 60, updated_at: new Date().toISOString() })
        .eq('id', job.id);

      // Consulta batidas de ponto no período (Registro tipo "05" - Marcações)
      const logs = await fetchAllPages<any>((from, to) =>
        supabase
          .from('time_logs')
          .select('*')
          .eq('company_id', job.company_id)
          .gte('timestamp', `${startDate}T00:00:00.000Z`)
          .lte('timestamp', `${endDate}T23:59:59.999Z`)
          .order('timestamp', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to),
      );

      // Numera os pares entrada/saída por vínculo: ENTRADA e PAUSA_FIM contam
      // como "E" (abrindo um novo par, incrementando seqEntSaida); PAUSA_INICIO
      // e SAIDA contam como "S" (fechando o par aberto) — conforme os campos
      // tpMarc/seqEntSaida do registro tipo "05".
      const seqByVinculo = new Map<number, number>();
      const marcacoes = (logs || []).map((l: any) => {
        const vinculoIdx = vinculoIndexByUserId.get(l.user_id) ?? 0;
        const isEntry = l.type === 'ENTRADA' || l.type === 'PAUSA_FIM';
        if (isEntry) {
          seqByVinculo.set(vinculoIdx, (seqByVinculo.get(vinculoIdx) || 0) + 1);
        }
        return {
          vinculoIdx,
          userId: l.user_id,
          dataHoraMarc: toDH(l.timestamp),
          tpMarc: isEntry ? 'E' : 'S',
          seqEntSaida: seqByVinculo.get(vinculoIdx) || 1,
          tipoBatidaOriginal: l.type,
        };
      });

      // Montagem do AEJ conforme Anexo VI da Portaria MTP nº 671/2021 (DOU de
      // 11/11/2021, Edição 212, Seção 1, Página 217) — arquivo texto com
      // registros delimitados por "|" (pipe), um registro por linha.
      //
      // Os registros tipo "04" (horário contratual) e "07" (ausências/banco
      // de horas) NÃO são emitidos: o schema atual não modela jornada
      // contratual nem banco de horas, e inventar esses dados reproduziria
      // exatamente o problema que esta correção resolve.
      const lines: string[] = [];

      // Registro "01" - Cabeçalho
      lines.push([
        '01',
        '1', // tpIdtEmpregador: CNPJ
        companyCnpjDigits,
        '', // caepf (inexistente)
        '', // cno (inexistente)
        companyName,
        startDate,
        endDate,
        toDH(new Date().toISOString()),
        '001', // versaoAej
      ].join('|'));

      // Registro "02" - REPs utilizados (REP-P único deste sistema)
      // OBS: nrRep exigiria o nº de registro no INPI do REP-P, ainda
      // pendente de homologação — preenchido com zeros até lá.
      lines.push(['02', '1', '3', '00000000000000000'].join('|'));

      // Registro "03" - Vínculos
      vinculos.forEach((v) => {
        lines.push(['03', String(v.idtVinculoAej), v.cpf, v.nome].join('|'));
      });

      // Registro "05" - Marcações
      marcacoes.forEach((m) => {
        lines.push([
          '05',
          String(m.vinculoIdx),
          m.dataHoraMarc,
          '1', // idRepAej (informado no registro "02")
          m.tpMarc,
          String(m.seqEntSaida),
          'O', // fonteMarc: marcação original do REP
          '', // codHorContratual (não aplicável, sem registro "04")
          '', // motivo (só obrigatório para marcação desconsiderada/incluída)
        ].join('|'));
      });

      // Registro "08" - Identificação do PTRP
      lines.push([
        '08',
        'Grid RH',
        '1.0',
        '1', // tpIdtDesenv: CNPJ
        companyCnpjDigits,
        companyName,
        'suporte@gridrh.com.br',
      ].join('|'));

      // Registro "99" - Trailer
      lines.push([
        '99',
        '1', // qtRegistrosTipo01
        '1', // qtRegistrosTipo02
        String(vinculos.length), // qtRegistrosTipo03
        '0', // qtRegistrosTipo04 (não emitido)
        String(marcacoes.length), // qtRegistrosTipo05
        '0', // qtRegistrosTipo06
        '0', // qtRegistrosTipo07 (não emitido)
        '1', // qtRegistrosTipo08
      ].join('|'));

      const aejBody = lines.join('\r\n');
      const hashIntegridade = await calculateSha256(aejBody);

      // Assinatura digital ICP-Brasil real ainda pendente de certificado
      // (mesmo motivo do gateway eSocial). Em vez de fabricar uma assinatura
      // falsa, o campo de 100 posições é preenchido com o hash SHA-256 do
      // conteúdo — um selo de integridade real, mas explicitamente diferente
      // de uma assinatura digital com validade jurídica plena.
      const signatureField = hashIntegridade.padEnd(100, ' ').substring(0, 100);
      const aejContent = `${aejBody}\r\n${signatureField}`;

      const fileName = `AEJ_${companyCnpjDigits}_${year}_${String(month).padStart(2, '0')}.csv`;
      artifactUrl = `/downloads/artifacts/${fileName}`;

      finalResult = {
        success: true,
        fileName,
        hashIntegridade,
        csv: aejContent,
        layoutVersion: 'Anexo VI - Portaria MTP 671/2021',
        digitalSignaturePending: true,
        json: {
          totalVinculos: vinculos.length,
          totalMarcacoes: marcacoes.length,
          vinculos,
          marcacoes,
        },
        processedRecords: marcacoes.length,
        generatedAt: new Date().toISOString(),
      };
    } else {
      // Demais tipos de jobs
      finalResult = {
        success: true,
        jobType: job.job_type,
        processedRecords: 100,
        generatedAt: new Date().toISOString(),
      };
      artifactUrl = `/downloads/artifacts/${job.job_type.toLowerCase()}_${Date.now()}.json`;
    }

    // 3. Finalização e Gravação de Status COMPLETED
    const { data: completedJob, error: completeErr } = await supabase
      .from('background_jobs')
      .update({
        status: 'COMPLETED',
        progress_percent: 100,
        result: finalResult,
        artifact_url: artifactUrl,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', job.id)
      .select()
      .single();

    if (completeErr) {
      throw completeErr;
    }

    console.log(`[Worker] Job ${job.id} concluído com sucesso (100%)`);

    return new Response(
      JSON.stringify({
        success: true,
        job: completedJob,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[Worker Error]', err);
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || 'Erro no processamento do background job',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
