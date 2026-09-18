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
    // Ator e empresa sao definidos no servidor pela RPC; o cliente so descreve a acao.
    await supabase.rpc('log_audit_event', {
      p_action_type: input.actionType,
      p_target_resource: input.targetResource,
      p_details: input.details ?? null,
      p_device_info: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
  } catch (err) {
    console.error('Falha ao registrar evento de auditoria:', err);
  }
}
