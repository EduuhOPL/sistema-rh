import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { AuditActionType } from '../../lib/audit/logAuditEvent';

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorEmail: string;
  actionType: AuditActionType;
  targetResource: string;
  deviceInfo: string | null;
  details: string | null;
  isPlatformSupport: boolean;
}

async function fetchAuditLogs(): Promise<AuditLogItem[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, actor_email, action_type, target_resource, device_info, details, is_platform_support, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    id: row.id,
    timestamp: row.created_at,
    actorEmail: row.actor_email,
    actionType: row.action_type,
    targetResource: row.target_resource,
    deviceInfo: row.device_info,
    details: row.details,
    isPlatformSupport: Boolean(row.is_platform_support),
  }));
}

export function useAuditLogs() {
  const { data, isLoading, error } = useQuery<AuditLogItem[]>({
    queryKey: ['audit-logs'],
    queryFn: fetchAuditLogs,
  });

  return { logs: data ?? [], loading: isLoading, error: error ? (error as Error).message : null };
}
