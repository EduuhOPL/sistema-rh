import { supabase } from '../supabaseClient';

/**
 * Envia um e-mail transacional real via a Edge Function send-notification-email
 * (Resend). Falhas são logadas mas nunca interrompem o fluxo principal que
 * chamou o envio (ex: aprovar férias não deve falhar porque o e-mail falhou).
 */
export async function sendNotificationEmail(to: string, subject: string, html: string): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke('send-notification-email', {
      body: { to, subject, html },
    });
    if (error) throw error;
  } catch (err) {
    console.error('Falha ao enviar notificação por e-mail:', err);
  }
}

export function emailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #1e293b;">
      <h2 style="color: #1e293b; border-bottom: 2px solid #6366f1; padding-bottom: 8px;">${title}</h2>
      <div style="font-size: 14px; line-height: 1.6;">${bodyHtml}</div>
      <p style="font-size: 11px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
        Notificação automática do Grid RH. Não responda a este e-mail.
      </p>
    </div>
  `;
}
