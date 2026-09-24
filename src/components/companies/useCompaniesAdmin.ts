import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';

export interface CompanyRow {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual: string;
  createdAt: string;
  isHome: boolean;
  adminName: string | null;
  adminEmail: string | null;
  employees: number;
  status: string | null;
  isExempt: boolean;
  blocked: boolean;
  monthlyPriceCents: number;
}

export interface NewCompanyInput {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  adminEmail: string;
  adminFullName: string;
  adminCargo: string;
}

async function fetchCompanies(): Promise<CompanyRow[]> {
  const { data, error } = await supabase.rpc('owner_companies_detail');
  if (error) throw error;
  return ((data as any[]) ?? []).map((r) => ({
    id: r.id,
    razaoSocial: r.razao_social,
    nomeFantasia: r.nome_fantasia,
    cnpj: r.cnpj,
    inscricaoEstadual: r.inscricao_estadual ?? '',
    createdAt: r.created_at,
    isHome: Boolean(r.is_home),
    adminName: r.admin_name,
    adminEmail: r.admin_email,
    employees: r.employees,
    status: r.sub_status,
    isExempt: Boolean(r.is_exempt),
    blocked: Boolean(r.blocked),
    monthlyPriceCents: r.monthly_price_cents,
  }));
}

/** Chama a Edge Function owner-companies e devolve a mensagem de erro real (nao o generico do SDK). */
async function invokeOwnerFunction<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('owner-companies', { body });
  if (error) {
    let message = error.message;
    try {
      const payload = await (error as any).context?.json?.();
      if (payload?.error) message = payload.error;
    } catch { /* mantem a mensagem do SDK */ }
    throw new Error(message);
  }
  if (!data?.success) throw new Error(data?.error || 'Não foi possível concluir.');
  return data as T;
}

export function useCompaniesAdmin() {
  const queryClient = useQueryClient();
  const query = useQuery<CompanyRow[]>({ queryKey: ['owner-companies'], queryFn: fetchCompanies });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['owner-companies'] });
    queryClient.invalidateQueries({ queryKey: ['billing-overview'] });
  };

  const createCompany = useMutation({
    mutationFn: (input: NewCompanyInput) =>
      invokeOwnerFunction<{ company_id: string; access_link: string | null }>({
        action: 'create',
        razao_social: input.razaoSocial,
        nome_fantasia: input.nomeFantasia,
        cnpj: input.cnpj,
        admin_email: input.adminEmail,
        admin_full_name: input.adminFullName,
        admin_cargo: input.adminCargo,
      }),
    onSuccess: refresh,
  });

  const updateCompany = useMutation({
    mutationFn: async (input: { id: string; razaoSocial: string; nomeFantasia: string; cnpj: string; inscricaoEstadual: string }) => {
      const { error } = await supabase.rpc('owner_update_company', {
        p_company_id: input.id,
        p_razao_social: input.razaoSocial,
        p_nome_fantasia: input.nomeFantasia,
        p_cnpj: input.cnpj,
        p_inscricao_estadual: input.inscricaoEstadual,
      });
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const accessLink = (companyId: string) =>
    invokeOwnerFunction<{ email: string; access_link: string }>({ action: 'access-link', company_id: companyId });

  const eraseCompany = useMutation({
    mutationFn: (input: { id: string; confirmCnpj: string }) =>
      invokeOwnerFunction<{ counts: Record<string, number> }>({ action: 'erase', company_id: input.id, confirm_cnpj: input.confirmCnpj }),
    onSuccess: refresh,
  });

  return {
    companies: query.data ?? [],
    loading: query.isLoading,
    error: query.error ? (query.error as Error).message : null,
    createCompany: createCompany.mutateAsync,
    updateCompany: updateCompany.mutateAsync,
    accessLink,
    eraseCompany: eraseCompany.mutateAsync,
  };
}
