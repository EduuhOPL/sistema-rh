// ==============================================================================
// SUPABASE EDGE FUNCTION: invite-employee
// Uso: gestor ou RH_ADMIN da própria empresa. Cria colaboradores com login de
// verdade — antes, tanto o organograma quanto a Admissão Digital só inseriam a
// linha em `profiles`, sem nunca criar a conta em auth.users: a pessoa nunca
// conseguia entrar. Nenhuma senha passa por aqui, só o link de defini-la.
// Nunca cria RH_ADMIN (isso continua exclusivo do dono da plataforma, via
// owner-companies) — só COLABORADOR ou GESTOR.
//
// action "invite":  organograma. Cria o login já ATIVO.
// action "admit":   Admissão Digital (passo 1). Cria o login já com o ID final,
//                   mas PENDENTE (is_active=false) — evita reconciliar IDs depois:
//                   os documentos anexados no mesmo passo já apontam pro ID certo.
// action "deactivate": desligamento. Marca o perfil inativo (o banco passa a negar todo acesso) e
//                   bloqueia o login para que a sessão não possa ser renovada.
// action "reactivate": Fila de desligados. Reativa um ex-colaborador (limpa o desligamento,
//                   desbloqueia o login e gera novo link de acesso).
// action "approve": Mesa de Validação (aprovação). Ativa o cadastro pendente e só
//                   ENTÃO gera o link de acesso — antes da aprovação ele não existe.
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

function randomPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('') + 'Aa1!';
}

const ALLOWED_ROLES = ['COLABORADOR', 'GESTOR'];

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

    // ---- identidade: gestor ou RH_ADMIN (com MFA) da própria empresa ----
    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!jwt) return json(401, { success: false, error: 'Acesso não autenticado.' });

    const { data: authData, error: authErr } = await createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    }).auth.getUser();
    if (authErr || !authData?.user) return json(401, { success: false, error: 'Sessão inválida ou expirada.' });

    const { data: caller } = await admin
      .from('profiles')
      .select('id, email, company_id, role, is_platform_owner')
      .eq('id', authData.user.id)
      .single();
    if (!caller?.company_id || (caller.role !== 'RH_ADMIN' && caller.role !== 'GESTOR')) {
      return json(403, { success: false, error: 'Apenas gestores ou administradores de RH podem gerenciar colaboradores.' });
    }
    if (caller.role === 'RH_ADMIN') {
      let aal = 'aal1';
      try {
        aal = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal ?? 'aal1';
      } catch { /* aal1 */ }
      if (aal !== 'aal2') return json(403, { success: false, error: 'Confirme o segundo fator (MFA) para continuar.' });
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      return json(400, { success: false, error: 'Corpo inválido.' });
    }

    const audit = (targetResource: string, details: string) =>
      admin.from('audit_logs').insert({
        company_id: caller.company_id,
        actor_id: caller.id,
        actor_email: caller.email,
        action_type: 'INSERT',
        target_resource: targetResource,
        details,
      });

    // ============================ DEACTIVATE (desligamento) ============================
    if (body.action === 'deactivate') {
      const profileId = String(body.profile_id ?? '');
      if (!profileId) return json(400, { success: false, error: 'Informe o colaborador.' });
      if (profileId === caller.id) return json(400, { success: false, error: 'Você não pode desligar o próprio acesso.' });

      const { data: target } = await admin
        .from('profiles')
        .select('id, full_name, company_id, is_active, is_platform_owner, role')
        .eq('id', profileId)
        .single();
      if (!target || target.company_id !== caller.company_id || target.is_platform_owner) {
        return json(404, { success: false, error: 'Colaborador não encontrado nesta empresa.' });
      }
      if (target.role === 'RH_ADMIN' && caller.role !== 'RH_ADMIN') {
        return json(403, { success: false, error: 'Só o RH pode desligar outro administrador de RH.' });
      }

      const { error: offErr } = await admin.from('profiles')
        .update({ is_active: false, deactivated_at: new Date().toISOString(), deactivated_by: caller.id })
        .eq('id', profileId);
      if (offErr) return json(500, { success: false, error: 'Não foi possível desligar o colaborador.' });

      // Perfis antigos criados sem login não têm usuário no Auth: o erro aqui é esperado e não bloqueia o desligamento.
      const { error: banErr } = await admin.auth.admin.updateUserById(profileId, { ban_duration: '876000h' });
      if (banErr) console.warn('[invite-employee] sem usuario de login para bloquear', profileId);

      await audit(`Colaborador ${target.full_name}`, 'Acesso desligado (perfil inativo e login bloqueado).');
      return json(200, { success: true });
    }

    // ============================ REACTIVATE (fila de desligados) ============================
    if (body.action === 'reactivate') {
      const profileId = String(body.profile_id ?? '');
      if (!profileId) return json(400, { success: false, error: 'Informe o colaborador.' });

      const { data: gone } = await admin
        .from('profiles')
        .select('id, full_name, email, is_active, company_id, deactivated_at')
        .eq('id', profileId)
        .single();
      if (!gone || gone.company_id !== caller.company_id || !gone.deactivated_at) {
        return json(404, { success: false, error: 'Colaborador desligado não encontrado nesta empresa.' });
      }
      if (!gone.email) return json(400, { success: false, error: 'Sem e-mail cadastrado — não é possível gerar o acesso.' });

      const { error: onErr } = await admin
        .from('profiles')
        .update({ is_active: true, deactivated_at: null, deactivated_by: null })
        .eq('id', profileId);
      if (onErr) return json(500, { success: false, error: 'Não foi possível reativar o colaborador.' });
      await admin.auth.admin.updateUserById(profileId, { ban_duration: 'none' });

      const { data: link } = await admin.auth.admin.generateLink({
        type: 'recovery',
        email: gone.email,
        options: { redirectTo: ALLOWED_ORIGINS[0] },
      });

      await audit(`Colaborador ${gone.full_name}`, 'Acesso reativado a partir da fila de desligados.');
      return json(200, { success: true, email: gone.email, access_link: link?.properties?.action_link ?? null });
    }

    // ============================ APPROVE (Mesa de Validação) ============================
    if (body.action === 'approve') {
      const profileId = String(body.profile_id ?? '');
      if (!profileId) return json(400, { success: false, error: 'Informe o candidato.' });

      const { data: pending } = await admin
        .from('profiles')
        .select('id, full_name, email, is_active, company_id, deactivated_at')
        .eq('id', profileId)
        .single();
      if (!pending || pending.company_id !== caller.company_id) {
        return json(404, { success: false, error: 'Candidato não encontrado nesta empresa.' });
      }
      if (pending.deactivated_at) {
        return json(409, { success: false, error: 'Esta pessoa foi desligada. Use "Reativar" na fila de desligados.' });
      }
      if (pending.is_active) return json(409, { success: false, error: 'Este cadastro já foi aprovado.' });
      if (!pending.email) return json(400, { success: false, error: 'Candidato sem e-mail cadastrado — não é possível gerar o acesso.' });

      const { error: activateErr } = await admin.from('profiles').update({ is_active: true }).eq('id', profileId);
      if (activateErr) return json(500, { success: false, error: 'Não foi possível ativar o cadastro.' });
      await admin.auth.admin.updateUserById(profileId, { ban_duration: 'none' }); // reativação após desligamento

      const { data: link } = await admin.auth.admin.generateLink({
        type: 'recovery',
        email: pending.email,
        options: { redirectTo: ALLOWED_ORIGINS[0] },
      });

      await audit(`Admissão ${pending.full_name}`, 'Admissão aprovada e login liberado pela Mesa de Validação.');

      return json(200, {
        success: true,
        email: pending.email,
        access_link: link?.properties?.action_link ?? null,
      });
    }

    // ============================ ADMIT (Admissão Digital) ============================
    if (body.action === 'admit') {
      const fullName = String(body.full_name ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!fullName) return json(400, { success: false, error: 'Informe o nome completo.' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { success: false, error: 'E-mail inválido.' });

      const { data: created, error: userErr } = await admin.auth.admin.createUser({
        email,
        password: randomPassword(),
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

      const { error: profileErr } = await admin.from('profiles').insert({
        id: userId,
        company_id: caller.company_id,
        full_name: fullName,
        email,
        cpf: body.cpf ? String(body.cpf) : null,
        cargo: body.cargo ? String(body.cargo) : null,
        departamento: body.departamento ? String(body.departamento) : null,
        birth_date: body.birth_date || null,
        rg_number: body.rg_number ? String(body.rg_number) : null,
        mother_name: body.mother_name ? String(body.mother_name) : null,
        is_active: false, // pendente ate a Mesa de Validacao aprovar
      });
      if (profileErr) {
        await admin.auth.admin.deleteUser(userId);
        return json(500, { success: false, error: 'Não foi possível registrar a admissão.' });
      }

      await audit(`Admissão ${fullName}`, 'Admissão iniciada (aguardando validação do RH).');

      return json(200, { success: true, profile_id: userId });
    }

    // ============================ INVITE (organograma) ============================
    const fullName = String(body.full_name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const cargo = String(body.cargo ?? '').trim();
    const departamento = String(body.departamento ?? '').trim();
    const role = ALLOWED_ROLES.includes(body.role) ? body.role : 'COLABORADOR';
    const gestorId = body.gestor_id ? String(body.gestor_id) : null;

    if (!fullName) return json(400, { success: false, error: 'Informe o nome completo.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { success: false, error: 'E-mail inválido.' });

    if (gestorId) {
      const { data: gestorProfile } = await admin.from('profiles').select('company_id').eq('id', gestorId).maybeSingle();
      if (!gestorProfile || gestorProfile.company_id !== caller.company_id) {
        return json(400, { success: false, error: 'Gestor selecionado não pertence à sua empresa.' });
      }
    }

    const { data: created, error: userErr } = await admin.auth.admin.createUser({
      email,
      password: randomPassword(), // ninguem conhece: o colaborador define a propria senha pelo link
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

    const { error: profileErr } = await admin.from('profiles').insert({
      id: userId,
      company_id: caller.company_id,
      full_name: fullName,
      email,
      role,
      cargo: cargo || null,
      departamento: departamento || null,
      gestor_id: gestorId,
      is_active: true,
    });
    if (profileErr) {
      await admin.auth.admin.deleteUser(userId);
      return json(500, { success: false, error: 'Não foi possível criar o perfil do colaborador.' });
    }

    const { data: link } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: { redirectTo: ALLOWED_ORIGINS[0] },
    });

    await audit(`Colaborador ${fullName}`, 'Colaborador convidado (conta de acesso criada) via organograma.');

    return json(200, {
      success: true,
      profile_id: userId,
      access_link: link?.properties?.action_link ?? null,
    });
  } catch (err: any) {
    console.error('[invite-employee]', err);
    return json(500, { success: false, error: 'Erro interno.' });
  }
});
