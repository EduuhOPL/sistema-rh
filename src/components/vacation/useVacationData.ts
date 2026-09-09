import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { sendNotificationEmail, emailLayout } from '../../lib/notifications/sendEmail';
import { logAuditEvent } from '../../lib/audit/logAuditEvent';
import { VacationRequest, VacationRequestFormData, EmployeeVacationRisk } from './types';
import { getClosedVacationCycle, getOpenVacationCycle, daysAccruedForMonths, computeRiskStatus } from './clt';

interface RawVacationRequest {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  days_count: number;
  abono_pecuniario: boolean;
  advance_thirteenth: boolean;
  status: VacationRequest['status'];
  created_at: string;
}

function mapRequest(row: RawVacationRequest, employeeName: string, department: string): VacationRequest {
  return {
    id: row.id,
    employeeName,
    department,
    startDate: row.start_date,
    endDate: row.end_date,
    daysCount: row.days_count,
    abonoPecuniario: row.abono_pecuniario,
    advanceThirteenth: row.advance_thirteenth,
    status: row.status,
    requestedAt: row.created_at.slice(0, 10),
  };
}

export interface MyVacationSummary {
  dataAdmissao: string | null;
  openCycle: ReturnType<typeof getOpenVacationCycle> | null;
  closedCycle: ReturnType<typeof getClosedVacationCycle> | null;
  saldoDias: number;
  requests: VacationRequest[];
}

async function fetchMyVacationSummary(userId: string, fullName: string, department: string): Promise<MyVacationSummary> {
  if (!isSupabaseConfigured) {
    return { dataAdmissao: null, openCycle: null, closedCycle: null, saldoDias: 0, requests: [] };
  }

  const { data: profileRow, error: profileError } = await supabase
    .from('profiles')
    .select('data_admissao')
    .eq('id', userId)
    .single();
  if (profileError) throw profileError;

  const { data: requestRows, error: requestsError } = await supabase
    .from('vacation_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (requestsError) throw requestsError;

  const dataAdmissao = profileRow?.data_admissao ?? null;
  const openCycle = dataAdmissao ? getOpenVacationCycle(dataAdmissao) : null;
  const closedCycle = dataAdmissao ? getClosedVacationCycle(dataAdmissao) : null;

  const requests = (requestRows ?? []).map((r: RawVacationRequest) => mapRequest(r, fullName, department));

  let saldoDias = 0;
  if (closedCycle) {
    const usedDays = requests
      .filter((r) => ['APROVADO', 'EM_GOZO', 'CONCLUIDO'].includes(r.status) && r.startDate >= closedCycle.start && r.startDate < closedCycle.concessivoEnd)
      .reduce((acc, r) => acc + r.daysCount, 0);
    saldoDias = Math.max(0, 30 - usedDays);
  } else if (openCycle) {
    saldoDias = daysAccruedForMonths(openCycle.monthsCompleted);
  }

  return { dataAdmissao, openCycle, closedCycle, saldoDias, requests };
}

export function useMyVacationData(userId: string | undefined, fullName: string, department: string) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<MyVacationSummary>({
    queryKey: ['my-vacation-summary', userId],
    queryFn: () => fetchMyVacationSummary(userId as string, fullName, department),
    enabled: Boolean(userId),
  });

  const submitRequestMutation = useMutation({
    mutationFn: async (formData: VacationRequestFormData & { endDate: string }) => {
      if (!userId) throw new Error('Sessão não encontrada.');
      const { data: caller, error: callerError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', userId)
        .single();
      if (callerError || !caller) throw new Error('Não foi possível identificar a empresa do usuário.');

      const { error } = await supabase.from('vacation_requests').insert({
        company_id: caller.company_id,
        user_id: userId,
        start_date: formData.startDate,
        end_date: formData.endDate,
        days_count: formData.durationDays,
        abono_pecuniario: formData.abonoPecuniario,
        advance_thirteenth: formData.advanceThirteenth,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-vacation-summary', userId] });
      queryClient.invalidateQueries({ queryKey: ['team-vacation-data'] });
    },
  });

  return {
    summary: data ?? null,
    loading: isLoading,
    submitRequest: submitRequestMutation.mutateAsync,
  };
}

export interface TeamVacationData {
  teamRequests: VacationRequest[];
  employeeRisks: EmployeeVacationRisk[];
  departments: string[];
}

async function fetchTeamVacationData(): Promise<TeamVacationData> {
  const empty: TeamVacationData = { teamRequests: [], employeeRisks: [], departments: [] };
  if (!isSupabaseConfigured) return empty;

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, full_name, departamento, data_admissao')
    .eq('is_active', true)
    .eq('is_platform_owner', false);
  if (profilesError) throw profilesError;

  const activeProfiles = profiles ?? [];
  const profileById = new Map(activeProfiles.map((p: any) => [p.id, p]));

  const { data: requestRows, error: requestsError } = await supabase
    .from('vacation_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (requestsError) throw requestsError;

  const teamRequests: VacationRequest[] = (requestRows ?? [])
    .map((row: RawVacationRequest) => {
      const p = profileById.get(row.user_id);
      if (!p) return null;
      return mapRequest(row, p.full_name, p.departamento || 'Geral');
    })
    .filter((r): r is VacationRequest => r !== null);

  const employeeRisks: EmployeeVacationRisk[] = [];
  for (const p of activeProfiles as any[]) {
    if (!p.data_admissao) continue;
    const closedCycle = getClosedVacationCycle(p.data_admissao);
    if (!closedCycle) continue;

    const usedDays = teamRequests
      .filter(
        (r) =>
          r.employeeName === p.full_name &&
          ['APROVADO', 'EM_GOZO', 'CONCLUIDO'].includes(r.status) &&
          r.startDate >= closedCycle.start &&
          r.startDate < closedCycle.concessivoEnd
      )
      .reduce((acc, r) => acc + r.daysCount, 0);
    const diasSaldo = Math.max(0, 30 - usedDays);
    if (diasSaldo <= 0) continue;

    employeeRisks.push({
      id: p.id,
      employeeName: p.full_name,
      department: p.departamento || 'Geral',
      periodoAquisitivoInicio: closedCycle.start,
      periodoConcessivoFim: closedCycle.concessivoEnd,
      diasSaldo,
      riskStatus: computeRiskStatus(closedCycle.concessivoEnd),
    });
  }

  const departments = Array.from(new Set(activeProfiles.map((p: any) => p.departamento || 'Geral'))).sort();

  return { teamRequests, employeeRisks, departments };
}

export function useTeamVacationData(enabled: boolean) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<TeamVacationData>({
    queryKey: ['team-vacation-data'],
    queryFn: fetchTeamVacationData,
    enabled,
  });

  const reviewMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      reviewerId,
      reviewerEmail,
    }: {
      id: string;
      status: 'APROVADO' | 'RECUSADO';
      reviewerId: string;
      reviewerEmail?: string;
    }) => {
      const { data: request, error: fetchError } = await supabase
        .from('vacation_requests')
        .select('user_id, start_date, end_date')
        .eq('id', id)
        .single();
      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('vacation_requests')
        .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      const { data: employee } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', request.user_id)
        .single();

      if (reviewerEmail) {
        logAuditEvent({
          actorId: reviewerId,
          actorEmail: reviewerEmail,
          actionType: 'UPDATE',
          targetResource: `Solicitação de Férias de ${employee?.full_name ?? request.user_id}`,
          details: `${status === 'APROVADO' ? 'Aprovação' : 'Recusa'} de férias (${request.start_date} a ${request.end_date}).`,
        });
      }

      if (employee?.email) {
        const isApproved = status === 'APROVADO';
        await sendNotificationEmail(
          employee.email,
          isApproved ? 'Suas férias foram aprovadas!' : 'Solicitação de férias recusada',
          emailLayout(
            isApproved ? 'Férias Aprovadas' : 'Solicitação Recusada',
            isApproved
              ? `<p>Olá, ${employee.full_name}!</p><p>Sua solicitação de férias de <strong>${request.start_date}</strong> a <strong>${request.end_date}</strong> foi aprovada.</p>`
              : `<p>Olá, ${employee.full_name}.</p><p>Sua solicitação de férias de <strong>${request.start_date}</strong> a <strong>${request.end_date}</strong> foi recusada pelo seu gestor. Entre em contato com o RH para mais detalhes.</p>`
          )
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['team-vacation-data'] });
    },
  });

  return {
    teamRequests: data?.teamRequests ?? [],
    employeeRisks: data?.employeeRisks ?? [],
    departments: data?.departments ?? [],
    loading: isLoading,
    reviewRequest: reviewMutation.mutateAsync,
  };
}
