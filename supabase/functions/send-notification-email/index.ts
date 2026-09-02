// ==============================================================================
// SUPABASE EDGE FUNCTION: send-notification-email
// Envio real de e-mail transacional via Resend (aprovação de férias,
// benefícios e avaliações de desempenho). Função genérica: quem chama monta
// o assunto/HTML, esta função só cuida do envio.
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationPayload {
  to: string;
  subject: string;
  html: string;
}

Deno.serve(async (req: Request) => {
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
