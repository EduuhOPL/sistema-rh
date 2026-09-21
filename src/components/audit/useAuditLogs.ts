import { keepPreviousData, useQuery } from '@tanstack/react-query';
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

export const AUDIT_PAGE_SIZE = 50;

export interface AuditFilters {
  page: number; // 0-based
  action: string; // 'TODOS' | tipo | 'SUPORTE'
  search: string;
}

export interface AuditPage {
  logs: AuditLogItem[];
  total: number;
  supportCount: number;
}

// remove caracteres que quebram a sintaxe do filtro .or() do PostgREST
const sanitizeSearch = (s: string) => s.replace(/[%,()*\\]/g, ' ').trim();

async function fetchAuditLogs({ page, action, search }: AuditFilters): Promise<AuditPage> {
  if (!isSupabaseConfigured) return { logs: [], total: 0, supportCount: 0 };

  let query = supabase
    .from('audit_logs')
    .select('id, actor_email, action_type, target_resource, device_info, details, is_platform_support, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * AUDIT_PAGE_SIZE, (page + 1) * AUDIT_PAGE_SIZE - 1);

  // Eventos do dono da plataforma ficam fora da lista padrao (mas continuam gravados e no filtro proprio)
  if (action === 'SUPORTE') query = query.eq('is_platform_support', true);
  else {
    query = query.eq('is_platform_support', false);
    if (action !== 'TODOS') query = query.eq('action_type', action);
  }

  const term = sanitizeSearch(search);
  if (term) {
    query = query.or(`actor_email.ilike.%${term}%,target_resource.ilike.%${term}%,details.ilike.%${term}%`);
  }

  const [{ data, count, error }, support] = await Promise.all([
    query,
    supabase.from('audit_logs').select('id', { count: 'exact', head: true }).eq('is_platform_support', true),
  ]);
  if (error) throw error;

  return {
    logs: (data ?? []).map((row: any) => ({
      id: row.id,
      timestamp: row.created_at,
      actorEmail: row.actor_email,
      actionType: row.action_type,
      targetResource: row.target_resource,
      deviceInfo: row.device_info,
      details: row.details,
      isPlatformSupport: Boolean(row.is_platform_support),
    })),
    total: count ?? 0,
    supportCount: support.count ?? 0,
  };
}

export function useAuditLogs(filters: AuditFilters) {
  const { data, isLoading, error } = useQuery<AuditPage>({
    queryKey: ['audit-logs', filters],
    queryFn: () => fetchAuditLogs(filters),
    placeholderData: keepPreviousData,
  });

  return {
    logs: data?.logs ?? [],
    total: data?.total ?? 0,
    supportCount: data?.supportCount ?? 0,
    loading: isLoading,
    error: error ? (error as Error).message : null,
  };
}
