import { supabase, isSupabaseConfigured } from '../supabaseClient';

/**
 * Registra na trilha de auditoria a LEITURA de dado pessoal sensivel (documento, folha).
 * Ator e empresa sao definidos no servidor. Nunca bloqueia a tela se o log falhar.
 */
export async function logSensitiveAccess(targetResource: string, details?: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    await supabase.rpc('log_audit_event', {
      p_action_type: 'VIEW',
      p_target_resource: targetResource,
      p_details: details ?? null,
      p_device_info: typeof navigator !== 'undefined' ? navigator.userAgent : null,
    });
  } catch (err) {
    console.error('Falha ao registrar acesso a dado sensivel:', err);
  }
}
