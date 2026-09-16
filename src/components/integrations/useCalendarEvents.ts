import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { getBrazilianNationalHolidays } from '../../lib/calendar/brazilianHolidays';
import { CalendarEventItem } from '../../services/calendarSyncService';

async function fetchCalendarEvents(userId: string): Promise<CalendarEventItem[]> {
  if (!isSupabaseConfigured) return [];

  const { data: caller, error: callerError } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', userId)
    .single();
  if (callerError || !caller) return [];

  const { data: vacations, error } = await supabase
    .from('vacation_requests')
    .select('id, start_date, end_date, status, profiles!user_id(full_name, email)')
    .eq('company_id', caller.company_id)
    .in('status', ['APROVADO', 'EM_GOZO']);
  if (error) throw error;

  const vacationEvents: CalendarEventItem[] = (vacations ?? []).map((v: any) => ({
    id: v.id,
    title: 'Férias Regulamentares',
    description: 'Período de férias aprovado pelo gestor.',
    startDate: v.start_date,
    endDate: v.end_date,
    employeeName: v.profiles?.full_name ?? 'Colaborador',
    employeeEmail: v.profiles?.email,
    category: 'FERIAS' as const,
  }));

  const currentYear = new Date().getFullYear();
  const holidayEvents: CalendarEventItem[] = getBrazilianNationalHolidays(currentYear).map((h) => ({
    id: `holiday-${h.date}`,
    title: h.name,
    description: 'Feriado Nacional obrigatório sem expediente.',
    startDate: h.date,
    endDate: h.date,
    employeeName: 'Todos',
    category: 'FERIADO' as const,
  }));

  return [...vacationEvents, ...holidayEvents].sort((a, b) => a.startDate.localeCompare(b.startDate));
}

export function useCalendarEvents() {
  const { profile } = useAuth();

  const { data, isLoading } = useQuery<CalendarEventItem[]>({
    queryKey: ['calendar-events', profile?.id],
    queryFn: () => fetchCalendarEvents(profile!.id),
    enabled: Boolean(profile?.id),
  });

  return { events: data ?? [], loading: isLoading };
}
