import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { ActiveTab } from './types';
import { UserRole } from '../../context/AuthContext';

async function fetchNavBadgeCounts(userRole: UserRole): Promise<Partial<Record<ActiveTab, number>>> {
  if (!isSupabaseConfigured) return {};

  const counts: Partial<Record<ActiveTab, number>> = {};

  if (userRole === 'GESTOR' || userRole === 'RH_ADMIN') {
    const { count } = await supabase
      .from('time_adjustments')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'PENDING');
    if (count) counts['aprovacoes'] = count;
  }

  if (userRole === 'RH_ADMIN') {
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', false)
      .eq('is_platform_owner', false);
    if (count) counts['validacao-rh'] = count;
  }

  return counts;
}

export function useNavBadgeCounts(userRole: UserRole) {
  const { data } = useQuery({
    queryKey: ['nav-badge-counts', userRole],
    queryFn: () => fetchNavBadgeCounts(userRole),
    refetchInterval: 60000,
  });

  return data ?? {};
}
