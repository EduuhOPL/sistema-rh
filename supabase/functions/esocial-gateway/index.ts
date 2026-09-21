// ==============================================================================
// SUPABASE EDGE FUNCTION: esocial-gateway
// Ponto Central de Integração Governamental eSocial (Layout v_S_01_02_00 / v_S_01_03_00)
// Geração Real de XML (S-2200 e S-1200), Validação contra XSDs e Assinatura Digital Segura
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildS2200Xml } from './builders/s2200Builder.ts';
import { buildS1200Xml } from './builders/s1200Builder.ts';
import { validateESocialXml } from './validator.ts';
import { signESocialXml } from './signer.ts';
import { ESocialGatewayRequest, ESocialEventResponse } from './types.ts';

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

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  // 1. Tratamento de CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error('[eSocial Gateway Misconfigured] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY não configurados.');
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Gateway misconfigurado: SUPABASE_SERVICE_ROLE_KEY não definida no ambiente da função.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Este gateway lida com dados pessoais e de folha de pagamento (CPF, salário,
    // dependentes) de qualquer colaborador informado no corpo da requisição.
    // Sem autenticação e checagem de empresa aqui, qualquer chamador poderia ler
    // ou gerar eventos de eSocial de OUTRAS empresas só informando um user_id/
    // company_id diferente — por isso a identidade é resolvida a partir do JWT
    // da requisição (nunca do que o cliente diz que é), e todo acesso é travado
    // à empresa do usuário autenticado.
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();

    if (!jwt || !supabaseAnonKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'Acesso não autenticado.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    });

    const { data: authData, error: authErr } = await authClient.auth.getUser();
    if (authErr || !authData?.user) {
      return new Response(
        JSON.stringify({ success: false, error: 'Sessão inválida ou expirada.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: callerProfile, error: callerErr } = await supabase
      .from('profiles')
      .select('id, role, company_id, is_platform_owner')
      .eq('id', authData.user.id)
      .single();

    if (callerErr || !callerProfile || callerProfile.role !== 'RH_ADMIN') {
      return new Response(
        JSON.stringify({ success: false, error: 'Apenas administradores de RH podem operar o gateway eSocial.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // MFA: RH_ADMIN so opera o gateway com a sessao confirmada no segundo fator (aal2).
    try {
      const payloadB64 = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const aal = JSON.parse(atob(payloadB64)).aal;
      if (aal !== 'aal2') {
        return new Response(
          JSON.stringify({ success: false, error: 'Confirme o segundo fator (MFA) para operar o eSocial.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: 'Sessão inválida.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Dono da plataforma atuando em empresa cliente: usa a empresa ativa dele.
    let callerCompanyId: string = callerProfile.company_id;
    if (callerProfile.is_platform_owner) {
      const { data: ctx } = await supabase
        .from('platform_owner_context')
        .select('company_id')
        .eq('user_id', callerProfile.id)
        .maybeSingle();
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

    let body: ESocialGatewayRequest = { action: 'list-events' };
    try {
      body = await req.json();
    } catch {
      // Body vazio
    }

    const { action } = body;

    // ==============================================================================
    // AÇÃO 1: GERAÇÃO DO EVENTO S-2200 (Admissão / Cadastramento Inicial)
    // ==============================================================================
    if (action === 'generate-s2200') {
      // Sempre restrito à própria empresa do chamador — body.company_id nunca é
      // usado para decidir de qual empresa o colaborador é.
      let profileQuery = supabase.from('profiles').select('*').eq('company_id', callerCompanyId);
      if (body.user_id) {
        profileQuery = profileQuery.eq('id', body.user_id);
      }
      const { data: profiles, error: profErr } = await profileQuery.limit(1);

      if (profErr || !profiles || profiles.length === 0) {
        return new Response(
          JSON.stringify({ success: false, error: 'Colaborador não encontrado na sua empresa.' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const profile = profiles[0];
      const companyId = callerCompanyId;

      // Buscar Empresa (Tenant)
      const { data: companies, error: compErr } = await supabase
        .from('companies')
        .select('*')
        .eq('id', companyId)
        .limit(1);

      if (compErr || !companies || companies.length === 0) {
        return new Response(
          JSON.stringify({ success: false, error: 'Empresa do colaborador não encontrada.' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const company = companies[0];

      // Gerar XML canônico S-2200
      let xml: string;
      try {
        xml = buildS2200Xml({
          company: {
            id: company.id,
            razao_social: company.razao_social,
            cnpj: company.cnpj,
            endereco: company.endereco,
          },
          profile: {
            id: profile.id,
            full_name: profile.full_name,
            cpf: profile.cpf,
            cargo: profile.cargo,
            departamento: profile.departamento,
            data_admissao: profile.data_admissao,
            base_salary: profile.base_salary,
            dependents_count: profile.dependents_count,
            birth_date: profile.birth_date,
          },
          environment: body.environment === 'PRODUCAO' ? '1' : '2',
        });
      } catch (validationErr: any) {
        return new Response(
          JSON.stringify({ success: false, error: validationErr.message }),
          { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validação contra XSD oficial S-2200
      const validation = validateESocialXml(xml, 'S-2200');

      // Verificação da Assinatura Digital (Ponto isolado - Pendente de Certificado)
      const signatureResult = await signESocialXml(xml);

      const refPeriod = profile.data_admissao
        ? profile.data_admissao.slice(0, 7)
        : new Date().toISOString().slice(0, 7);

      // Persistência na tabela esocial_events
      const { data: savedEvent, error: saveErr } = await supabase
        .from('esocial_events')
        .insert({
          company_id: company.id,
          user_id: profile.id,
          event_type: 'S-2200',
          reference_period: refPeriod,
          status: validation.valid ? 'GERADO' : 'ERRO_VALIDACAO',
          payload_xml: xml,
          payload_json: {
            profile_name: profile.full_name,
            cargo: profile.cargo,
            validation,
            digital_signature: signatureResult,
          },
          error_message: validation.valid ? null : JSON.stringify(validation.issues),
        })
        .select('id')
        .single();

      const response: ESocialEventResponse = {
        success: true,
        event_id: savedEvent?.id,
        event_type: 'S-2200',
        company_id: company.id,
        user_id: profile.id,
        reference_period: refPeriod,
        xml,
        validation,
        digital_signature: signatureResult,
        transmission: {
          status: 'BLOCKED_PENDING_CERTIFICATE',
          message: 'Transmissão aguardando configuração de Certificado Digital ICP-Brasil A1/A3.',
        },
      };

      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ==============================================================================
    // AÇÃO 2: GERAÇÃO DO EVENTO S-1200 (Remuneração de Trabalhador RGPS / Folha)
    // ==============================================================================
    if (action === 'generate-s1200') {
      // Sempre restrito à própria empresa do chamador.
      let payslipQuery = supabase
        .from('payslips')
        .select('*, payslip_items(*)')
        .eq('company_id', callerCompanyId);

      if (body.payslip_id) {
        payslipQuery = payslipQuery.eq('id', body.payslip_id);
      } else if (body.user_id) {
        payslipQuery = payslipQuery.eq('user_id', body.user_id).order('created_at', { ascending: false });
      }

      const { data: payslips, error: payErr } = await payslipQuery.limit(1);

      let payslipData: any = null;
      let profileData: any = null;
      let companyData: any = null;

      if (!payErr && payslips && payslips.length > 0) {
        payslipData = payslips[0];

        // Buscar Profile (sempre confirmando que pertence à mesma empresa)
        const { data: profs } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', payslipData.user_id)
          .eq('company_id', callerCompanyId)
          .limit(1);
        if (profs && profs.length > 0) profileData = profs[0];

        // Buscar Company
        const { data: comps } = await supabase.from('companies').select('*').eq('id', callerCompanyId).limit(1);
        if (comps && comps.length > 0) companyData = comps[0];
      }

      // Sem payslip real, não há folha fechada para gerar o evento — gerar a
      // partir de dados contratuais fabricaria um salário e uma folha que
      // nunca existiram. O usuário precisa fechar a competência primeiro
      // (PayrollScreen → "Fechar Competência"), que persiste um payslip real.
      if (!payslipData || !profileData || !companyData) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Nenhuma folha de pagamento fechada encontrada para este colaborador. Feche a competência em Folha de Pagamento antes de gerar o evento S-1200.',
          }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const items = payslipData.payslip_items || payslipData.items || [];

      // Gerar XML canônico S-1200
      let xml: string;
      try {
        xml = buildS1200Xml({
          company: {
            id: companyData.id,
            razao_social: companyData.razao_social,
            cnpj: companyData.cnpj,
          },
          profile: {
            id: profileData.id,
            full_name: profileData.full_name,
            cpf: profileData.cpf,
            birth_date: profileData.birth_date,
          },
          payslip: {
            id: payslipData.id,
            reference_year: payslipData.reference_year,
            reference_month: payslipData.reference_month,
            base_salary: Number(payslipData.base_salary || 0),
            total_earnings: Number(payslipData.total_earnings || 0),
            total_deductions: Number(payslipData.total_deductions || 0),
            net_salary: Number(payslipData.net_salary || 0),
            items: items.map((i: any) => ({
              rubric_code: i.rubric_code,
              description: i.description,
              item_type: i.item_type,
              reference_quantity: i.reference_quantity,
              amount: Number(i.amount || 0),
            })),
          },
          environment: body.environment === 'PRODUCAO' ? '1' : '2',
        });
      } catch (validationErr: any) {
        return new Response(
          JSON.stringify({ success: false, error: validationErr.message }),
          { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validação contra XSD oficial S-1200
      const validation = validateESocialXml(xml, 'S-1200');

      // Verificação da Assinatura Digital
      const signatureResult = await signESocialXml(xml);

      const refPeriod = `${payslipData.reference_year}-${String(payslipData.reference_month).padStart(2, '0')}`;

      // Persistência na tabela esocial_events
      const { data: savedEvent } = await supabase
        .from('esocial_events')
        .insert({
          company_id: companyData.id,
          user_id: profileData.id,
          event_type: 'S-1200',
          reference_period: refPeriod,
          status: validation.valid ? 'GERADO' : 'ERRO_VALIDACAO',
          payload_xml: xml,
          payload_json: {
            profile_name: profileData.full_name,
            payslip_id: payslipData.id,
            validation,
            digital_signature: signatureResult,
          },
          error_message: validation.valid ? null : JSON.stringify(validation.issues),
        })
        .select('id')
        .single();

      const response: ESocialEventResponse = {
        success: true,
        event_id: savedEvent?.id,
        event_type: 'S-1200',
        company_id: companyData.id,
        user_id: profileData.id,
        reference_period: refPeriod,
        xml,
        validation,
        digital_signature: signatureResult,
        transmission: {
          status: 'BLOCKED_PENDING_CERTIFICATE',
          message: 'Transmissão bloqueada: Certificado Digital ICP-Brasil pendente.',
        },
      };

      return new Response(JSON.stringify(response), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ==============================================================================
    // AÇÃO 3: VALIDAÇÃO AVULSA DE XML CONTRA XSD
    // ==============================================================================
    if (action === 'validate-xml') {
      const xmlToValidate = body.xml || '';
      const validation = validateESocialXml(xmlToValidate, body.event_type);
      return new Response(JSON.stringify(validation), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // ==============================================================================
    // AÇÃO 4: TRANSMISSÃO CONTROLADA (Verificação Estrita de Certificado)
    // ==============================================================================
    if (action === 'transmit-event') {
      // Validação do ponto de assinatura digital
      const signatureCheck = await signESocialXml(body.xml || '');

      if (signatureCheck.status === 'PENDING_CERTIFICATE') {
        return new Response(
          JSON.stringify({
            success: false,
            transmission_status: 'BLOCKED_PENDING_CERTIFICATE',
            error: 'Certificado Digital ICP-Brasil (A1/A3) pendente de configuração.',
            message:
              'A transmissão real ao Ambiente Nacional do eSocial requer assinatura digital padrão ICP-Brasil (XML-DSig RSA-SHA256). ' +
              'Nenhuma transmissão fictícia é permitida pelo gateway.',
            digital_signature: signatureCheck,
          }),
          { status: 422, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // A assinatura já não está mais pendente, mas o envio real ao webservice
      // SOAP do eSocial (WsEnviarLoteEventos) ainda não foi implementado. Sem
      // este `return`, a requisição cairia sem querer na Ação 5 (listar
      // eventos) e devolveria uma listagem em vez de transmitir — ou de
      // recusar explicitamente — o evento.
      return new Response(
        JSON.stringify({
          success: false,
          transmission_status: 'NOT_IMPLEMENTED',
          error: 'Envio ao webservice SOAP do eSocial (WsEnviarLoteEventos) ainda não implementado neste gateway.',
        }),
        { status: 501, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ==============================================================================
    // AÇÃO 5: LISTAR EVENTOS REGISTRADOS
    // ==============================================================================
    // Sempre restrito à empresa do chamador — nunca ao company_id que o cliente enviar.
    const { data: events, error: listErr } = await supabase
      .from('esocial_events')
      .select('*')
      .eq('company_id', callerCompanyId)
      .order('created_at', { ascending: false })
      .limit(50);

    return new Response(JSON.stringify({ success: true, events: events || [] }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err.message || 'Erro interno no esocial-gateway' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
