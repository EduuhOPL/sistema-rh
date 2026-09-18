import { supabase, isSupabaseConfigured } from '../supabaseClient';

export type AuditActionType = 'INSERT' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'LOGIN' | 'VIEW';

export interface AuditEventInput {
  actorId: string;
  actorEmail: string;
  actionType: AuditActionType;
  targetResource: string;
  details?: string;
}

/**
 * Registra um evento real na trilha de auditoria. Nunca lança erro nem
 * bloqueia a ação principal que a chamou — se o log falhar, a ação de
 * negócio (aprovar férias, assinar documento etc.) continua funcionando.
 */
export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  if (!isSupabaseConfigured) return;

  try {
    const { data: caller } = await supabase.from('profiles').select('company_id').eq('id', input.actorId).single();
    if (!caller) return;

    await supabase.from('audit_logs').insert({
      company_id: caller.company_id,
      actor_id: input.actorId,
      actor_email: input.actorEmail,
      action_type: input.actionType,
      target_resource: input.targetResource,
      details: input.details ?? null,
      device_info: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
  } catch (err) {
    console.error('Falha ao registrar evento de auditoria:', err);
  }
}
