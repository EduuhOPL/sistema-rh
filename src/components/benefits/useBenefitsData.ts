import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { sendNotificationEmail, emailLayout } from '../../lib/notifications/sendEmail';
import { logAuditEvent } from '../../lib/audit/logAuditEvent';
import { BenefitItem, EmployeeBenefit } from '../../types/rh';

async function fetchBenefits(): Promise<BenefitItem[]> {
  if (!isSupabaseConfigured) return [];

  const { data: catalog, error } = await supabase
    .from('benefits_catalog')
    .select('*')
    .order('created_at');
  if (error) throw error;

  const { data: enrollments, error: enrollError } = await supabase
    .from('employee_benefits')
    .select('benefit_id')
    .eq('status', 'ATIVO');
  if (enrollError) throw enrollError;

  const enrolledCountByBenefit = new Map<string, number>();
  for (const row of enrollments ?? []) {
    enrolledCountByBenefit.set(row.benefit_id, (enrolledCountByBenefit.get(row.benefit_id) ?? 0) + 1);
  }

  return (catalog ?? []).map((b: any) => ({
    id: b.id,
    company_id: b.company_id,
    name: b.name,
    category: b.category,
    provider_name: b.provider_name,
    cost_company: Number(b.cost_company),
    cost_employee: Number(b.cost_employee),
    employee_discount_percentage: b.employee_discount_percentage != null ? Number(b.employee_discount_percentage) : undefined,
    description: b.description ?? undefined,
    is_active: b.is_active,
    enrolled_count: enrolledCountByBenefit.get(b.id) ?? 0,
  }));
}

export function useBenefitsData() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<BenefitItem[]>({
    queryKey: ['benefits_catalog'],
    queryFn: fetchBenefits,
  });

  const createBenefitMutation = useMutation({
    mutationFn: async (input: Omit<BenefitItem, 'id' | 'is_active' | 'enrolled_count'>) => {
      const { data: authData } = await supabase.auth.getUser();
      const authId = authData.user?.id;
      if (!authId) throw new Error('Sessão não encontrada.');

      const { data: caller, error: callerError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', authId)
        .single();
      if (callerError || !caller) throw new Error('Não foi possível identificar a empresa do usuário.');

      const { data: created, error } = await supabase
        .from('benefits_catalog')
        .insert({
          company_id: caller.company_id,
          name: input.name,
          category: input.category,
          provider_name: input.provider_name,
          cost_company: input.cost_company,
          cost_employee: input.cost_employee,
          employee_discount_percentage: input.employee_discount_percentage ?? 0,
          description: input.description ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['benefits_catalog'] });
    },
  });

  return {
    benefits: data ?? [],
    loading: isLoading,
    createBenefit: createBenefitMutation.mutateAsync,
  };
}

export type MyEnrollmentStatus = Record<string, { id: string; status: EmployeeBenefit['status'] }>;

async function fetchMyEnrollments(userId: string): Promise<MyEnrollmentStatus> {
  if (!isSupabaseConfigured) return {};

  const { data, error } = await supabase
    .from('employee_benefits')
    .select('id, benefit_id, status')
    .eq('user_id', userId);
  if (error) throw error;

  const map: MyEnrollmentStatus = {};
  for (const row of data ?? []) {
    map[row.benefit_id] = { id: row.id, status: row.status };
  }
  return map;
}

export function useMyBenefitEnrollments(userId: string | undefined) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<MyEnrollmentStatus>({
    queryKey: ['my-benefit-enrollments', userId],
    queryFn: () => fetchMyEnrollments(userId as string),
    enabled: Boolean(userId),
  });

  const requestEnrollmentMutation = useMutation({
    mutationFn: async (benefitId: string) => {
      if (!userId) throw new Error('Sessão não encontrada.');

      const { data: caller, error: callerError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', userId)
        .single();
      if (callerError || !caller) throw new Error('Não foi possível identificar a empresa do usuário.');

      const { error } = await supabase.from('employee_benefits').upsert(
        {
          user_id: userId,
          company_id: caller.company_id,
          benefit_id: benefitId,
          status: 'PENDENTE',
          opt_in_date: new Date().toISOString().slice(0, 10),
          reviewed_by: null,
          reviewed_at: null,
        },
        { onConflict: 'user_id,benefit_id' }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-benefit-enrollments', userId] });
      queryClient.invalidateQueries({ queryKey: ['pending-benefit-approvals'] });
    },
  });

  return {
    enrollments: data ?? {},
    loading: isLoading,
    requestEnrollment: requestEnrollmentMutation.mutateAsync,
  };
}

export interface PendingBenefitRequest {
  id: string;
  employeeName: string;
  benefitName: string;
  costEmployee: number;
  optInDate: string;
}

async function fetchPendingBenefitApprovals(): Promise<PendingBenefitRequest[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('employee_benefits')
    .select('id, opt_in_date, profiles!user_id(full_name), benefits_catalog(name, cost_employee)')
    .eq('status', 'PENDENTE')
    .order('opt_in_date', { ascending: true });
  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    id: row.id,
    employeeName: row.profiles?.full_name ?? 'Colaborador',
    benefitName: row.benefits_catalog?.name ?? 'Benefício',
    costEmployee: Number(row.benefits_catalog?.cost_employee ?? 0),
    optInDate: row.opt_in_date,
  }));
}

export function usePendingBenefitApprovals(enabled: boolean) {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery<PendingBenefitRequest[]>({
    queryKey: ['pending-benefit-approvals'],
    queryFn: fetchPendingBenefitApprovals,
    enabled,
  });

  const reviewEnrollmentMutation = useMutation({
    mutationFn: async ({
      id,
      status,
      reviewerId,
      reviewerEmail,
    }: {
      id: string;
      status: 'ATIVO' | 'RECUSADO';
      reviewerId: string;
      reviewerEmail?: string;
    }) => {
      const { data: enrollment, error: fetchError } = await supabase
        .from('employee_benefits')
        .select('user_id, profiles!user_id(email, full_name), benefits_catalog(name)')
        .eq('id', id)
        .single();
      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('employee_benefits')
        .update({ status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      const employee = (enrollment as any)?.profiles;
      const benefitName = (enrollment as any)?.benefits_catalog?.name ?? 'benefício';

      if (reviewerEmail) {
        logAuditEvent({
          actorId: reviewerId,
          actorEmail: reviewerEmail,
          actionType: 'UPDATE',
          targetResource: `Adesão a Benefício "${benefitName}" de ${employee?.full_name ?? ''}`,
          details: status === 'ATIVO' ? 'Adesão a benefício aprovada.' : 'Adesão a benefício recusada.',
        });
      }

      if (employee?.email) {
        const isApproved = status === 'ATIVO';
        await sendNotificationEmail(
          employee.email,
          isApproved ? 'Sua adesão a um benefício foi aprovada!' : 'Solicitação de benefício recusada',
          emailLayout(
            isApproved ? 'Adesão Aprovada' : 'Adesão Recusada',
            isApproved
              ? `<p>Olá, ${employee.full_name}!</p><p>Sua adesão ao benefício <strong>${benefitName}</strong> foi aprovada e já está ativa.</p>`
              : `<p>Olá, ${employee.full_name}.</p><p>Sua solicitação de adesão ao benefício <strong>${benefitName}</strong> foi recusada. Entre em contato com o RH para mais detalhes.</p>`
          )
        );
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-benefit-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['benefits_catalog'] });
      queryClient.invalidateQueries({ queryKey: ['my-benefit-enrollments'] });
    },
  });

  return {
    pendingRequests: data ?? [],
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refresh: refetch,
    reviewEnrollment: reviewEnrollmentMutation.mutateAsync,
  };
}
