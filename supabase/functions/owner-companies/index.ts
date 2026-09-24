// ==============================================================================
// SUPABASE EDGE FUNCTION: owner-companies
// Uso exclusivo do DONO da plataforma (com MFA confirmado, aal2).
//   action "create":      cria usuario de acesso + empresa + perfil RH_ADMIN e devolve um link
//                         para o administrador DEFINIR A PROPRIA SENHA (nenhuma senha trafega).
//   action "access-link": gera um novo link (o anterior expira) para o admin de RH da empresa.
// A empresa nasce em teste gratis (trigger create_trial_subscription).
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

function buildCors(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
}

function isValidCnpj(input: string): boolean {
  const d = input.replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce((acc, w, i) => acc + Number(d[i]) * w, 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

function formatCnpj(input: string): string {
  const d = input.replace(/\D/g, '');
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`;
}

function randomPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('') + 'Aa1!';
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    if (!supabaseUrl || !serviceKey || !anonKey) return json(500, { success: false, error: 'Função mal configurada.' });

    const admin = createClient(supabaseUrl, serviceKey);

    // ---- identidade: dono da plataforma com MFA (aal2) ----
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!jwt) return json(401, { success: false, error: 'Acesso não autenticado.' });

    const { data: authData, error: authErr } = await createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    }).auth.getUser();
    if (authErr || !authData?.user) return json(401, { success: false, error: 'Sessão inválida ou expirada.' });

    let aal = 'aal1';
    try {
      aal = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal ?? 'aal1';
    } catch { /* aal1 */ }

    const { data: owner } = await admin
      .from('profiles')
      .select('id, email, is_platform_owner')
      .eq('id', authData.user.id)
      .single();
    if (!owner?.is_platform_owner) return json(403, { success: false, error: 'Apenas o dono da plataforma.' });
    if (aal !== 'aal2') return json(403, { success: false, error: 'Confirme o segundo fator (MFA) para continuar.' });

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      return json(400, { success: false, error: 'Corpo inválido.' });
    }

    const redirectTo = ALLOWED_ORIGINS[0];

    const audit = (companyId: string, target: string, details: string, actionType = 'INSERT') =>
      admin.from('audit_logs').insert({
        company_id: companyId,
        actor_id: owner.id,
        actor_email: owner.email,
        action_type: actionType,
        target_resource: target,
        details,
        is_platform_support: true,
      });

    // ============================ CREATE ============================
    if (body.action === 'create') {
      const razao = String(body.razao_social ?? '').trim();
      const fantasia = String(body.nome_fantasia ?? '').trim();
      const cnpjRaw = String(body.cnpj ?? '');
      const email = String(body.admin_email ?? '').trim().toLowerCase();
      const adminName = String(body.admin_full_name ?? '').trim();
      const adminCargo = String(body.admin_cargo ?? '').trim() || 'Administrador de RH';

      if (!razao || !fantasia || !adminName) return json(400, { success: false, error: 'Preencha razão social, nome fantasia e o nome do administrador.' });
      if (!isValidCnpj(cnpjRaw)) return json(400, { success: false, error: 'CNPJ inválido.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { success: false, error: 'E-mail do administrador inválido.' });

      const cnpj = formatCnpj(cnpjRaw);
      const { data: dup } = await admin.from('companies').select('id').eq('cnpj', cnpj).maybeSingle();
      if (dup) return json(409, { success: false, error: 'Já existe uma empresa com este CNPJ.' });

      const { data: created, error: userErr } = await admin.auth.admin.createUser({
        email,
        password: randomPassword(), // ninguem conhece: o admin define a propria senha pelo link
        email_confirm: true,
      });
      if (userErr || !created?.user) {
        const exists = /already|registered|exists/i.test(userErr?.message ?? '');
        return json(exists ? 409 : 500, {
          success: false,
          error: exists ? 'Já existe um usuário com este e-mail.' : 'Não foi possível criar o usuário de acesso.',
        });
      }
      const userId = created.user.id;

      const rollback = async (companyId?: string) => {
        if (companyId) await admin.from('companies').delete().eq('id', companyId);
        await admin.auth.admin.deleteUser(userId);
      };

      const { data: company, error: companyErr } = await admin
        .from('companies')
        .insert({ razao_social: razao, nome_fantasia: fantasia, cnpj })
        .select('id')
        .single();
      if (companyErr || !company) {
        await rollback();
        return json(500, { success: false, error: 'Não foi possível criar a empresa.' });
      }

      const { error: profileErr } = await admin.from('profiles').insert({
        id: userId,
        company_id: company.id,
        full_name: adminName,
        email,
        role: 'RH_ADMIN',
        cargo: adminCargo,
        departamento: 'Recursos Humanos',
      });
      if (profileErr) {
        await rollback(company.id);
        return json(500, { success: false, error: 'Não foi possível criar o perfil do administrador.' });
      }

      const { data: link } = await admin.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo } });
      await audit(company.id, `Empresa ${fantasia}`, 'Empresa criada pelo dono da plataforma.');

      return json(200, {
        success: true,
        company_id: company.id,
        access_link: link?.properties?.action_link ?? null,
      });
    }

    // ============================ ERASE (encerrar empresa) ============================
    // Irreversivel. Exige: assinatura CANCELED (a funcao SQL confere), CNPJ digitado igual ao da empresa,
    // e nunca a empresa do proprio dono. Apaga o banco, os arquivos e os logins dos usuarios.
    if (body.action === 'erase') {
      const companyId = String(body.company_id ?? '');
      const typed = String(body.confirm_cnpj ?? '').replace(/\D/g, '');
      if (!companyId) return json(400, { success: false, error: 'Informe a empresa.' });

      const { data: company } = await admin.from('companies').select('id, nome_fantasia, cnpj').eq('id', companyId).maybeSingle();
      if (!company) return json(404, { success: false, error: 'Empresa não encontrada.' });
      if (!typed || typed !== String(company.cnpj).replace(/\D/g, '')) {
        return json(400, { success: false, error: 'O CNPJ digitado não confere com o da empresa.' });
      }

      // Pre-condicoes conferidas ANTES de apagar qualquer coisa (a funcao SQL repete a checagem como 2a trava).
      const { data: subRow } = await admin.from('subscriptions').select('status').eq('company_id', companyId).maybeSingle();
      if (subRow?.status !== 'CANCELED') {
        return json(400, { success: false, error: 'Cancele a assinatura da empresa antes de encerrá-la (status precisa ser "Cancelada").' });
      }
      const { data: ownerProfile } = await admin.from('profiles').select('id').eq('company_id', companyId).eq('is_platform_owner', true).limit(1);
      if (ownerProfile && ownerProfile.length > 0) {
        return json(400, { success: false, error: 'Esta é a empresa do dono da plataforma: não pode ser apagada.' });
      }

      // arquivos do bucket (caminho: <empresa>/<usuario>/<arquivo>) — antes do banco, para nao perder a referencia
      let removedFiles = 0;
      const bucket = admin.storage.from('hr-documents');
      const { data: folders } = await bucket.list(companyId, { limit: 1000 });
      for (const folder of folders ?? []) {
        const { data: files } = await bucket.list(`${companyId}/${folder.name}`, { limit: 1000 });
        const paths = (files ?? []).map((f) => `${companyId}/${folder.name}/${f.name}`);
        if (paths.length) {
          const { error: rmErr } = await bucket.remove(paths);
          if (!rmErr) removedFiles += paths.length;
        }
      }

      const { data: result, error: eraseErr } = await admin.rpc('erase_company_data', {
        p_company_id: companyId,
        p_actor_email: owner.email,
      });
      if (eraseErr) return json(400, { success: false, error: eraseErr.message });

      // logins (auth.users) dos usuarios da empresa
      let removedUsers = 0;
      for (const uid of (result?.user_ids ?? []) as string[]) {
        const { error: delErr } = await admin.auth.admin.deleteUser(uid);
        if (!delErr) removedUsers += 1;
      }

      return json(200, { success: true, counts: { ...(result?.counts ?? {}), arquivos: removedFiles, logins: removedUsers } });
    }

    // ============================ ACCESS-LINK ============================
    if (body.action === 'access-link') {
      const companyId = String(body.company_id ?? '');
      if (!companyId) return json(400, { success: false, error: 'Informe a empresa.' });

      const { data: adminProfile } = await admin
        .from('profiles')
        .select('email')
        .eq('company_id', companyId)
        .eq('role', 'RH_ADMIN')
        .eq('is_platform_owner', false)
        .eq('is_active', true)
        .order('created_at')
        .limit(1)
        .maybeSingle();
      if (!adminProfile?.email) return json(404, { success: false, error: 'Esta empresa não tem administrador de RH ativo.' });

      const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
        type: 'recovery',
        email: adminProfile.email,
        options: { redirectTo },
      });
      if (linkErr || !link?.properties?.action_link) return json(500, { success: false, error: 'Não foi possível gerar o link.' });

      await audit(companyId, 'Link de acesso', 'Novo link de definição de senha gerado para o administrador de RH.', 'LOGIN');
      return json(200, { success: true, email: adminProfile.email, access_link: link.properties.action_link });
    }

    return json(400, { success: false, error: 'Ação desconhecida.' });
  } catch (err: any) {
    console.error('[owner-companies]', err);
    return json(500, { success: false, error: 'Erro interno.' });
  }
});
