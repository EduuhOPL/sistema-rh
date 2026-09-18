// ==============================================================================
// SUPABASE EDGE FUNCTION: send-notification-email
// Envio real de e-mail transacional via Resend (aprovação de férias,
// benefícios e avaliações de desempenho). Função genérica: quem chama monta
// o assunto/HTML, esta função só cuida do envio.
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

interface NotificationPayload {
  to: string;
  subject: string;
  html: string;
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromAddress = Deno.env.get('NOTIFICATIONS_FROM_EMAIL') || 'Grid RH <onboarding@resend.dev>';

    if (!resendApiKey) {
      console.error('[Notification Misconfigured] RESEND_API_KEY não configurada no ambiente da função.');
      return new Response(
        JSON.stringify({ success: false, error: 'Serviço de notificação não configurado (RESEND_API_KEY ausente).' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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
    let callerCompanyId: string = callerProfile.company_id;
    if (callerProfile.is_platform_owner) {
      const { data: ctx } = await supabase.from('platform_owner_context').select('company_id').eq('user_id', callerProfile.id).maybeSingle();
      if (ctx?.company_id) callerCompanyId = ctx.company_id;
    }

    let payload: NotificationPayload;
    try {
      payload = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ success: false, error: 'Corpo da requisição inválido.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!payload.to || !payload.subject || !payload.html) {
      return new Response(
        JSON.stringify({ success: false, error: 'Campos obrigatórios: to, subject, html.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Anti-relé: só envia para e-mail de colaborador da mesma empresa do chamador.
    if (typeof payload.to !== 'string' || payload.subject.length > 200 || payload.html.length > 50000) {
      return new Response(JSON.stringify({ success: false, error: 'Destinatário ou conteúdo inválido.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const { data: recipient } = await supabase
      .from('profiles')
      .select('id')
      .eq('company_id', callerCompanyId)
      .ilike('email', payload.to.trim())
      .maybeSingle();
    if (!recipient) {
      return new Response(JSON.stringify({ success: false, error: 'Destinatário não pertence à sua empresa.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      }),
    });

    const resendData = await resendResponse.json();

    if (!resendResponse.ok) {
      console.error('[Resend Error]', resendData);
      return new Response(
        JSON.stringify({ success: false, error: resendData?.message || 'Falha ao enviar e-mail via Resend.' }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, id: resendData?.id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[Notification Worker Error]', err);
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'Erro ao enviar notificação.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
