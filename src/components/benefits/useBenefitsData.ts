import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { BenefitItem } from '../../types/rh';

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
