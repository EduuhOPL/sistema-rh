import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { fetchOwnCompanyId, fetchPersistedPayslips, fetchCompanyInfo, CompanyInfo } from '../../hooks/usePayrollPersistence';
import { Payslip } from '../../types/rh';

export interface LatestPayrollExport {
  payslips: Payslip[];
  competencia: string | null; // "MM/AAAA"
  companyInfo: CompanyInfo | null;
}

async function fetchLatestClosedPayslips(userId: string): Promise<LatestPayrollExport> {
  if (!isSupabaseConfigured) return { payslips: [], competencia: null, companyInfo: null };

  const companyId = await fetchOwnCompanyId(userId);
  if (!companyId) return { payslips: [], competencia: null, companyInfo: null };

  const companyInfo = await fetchCompanyInfo(companyId);

  const { data: latestRun, error } = await supabase
    .from('payroll_runs')
    .select('reference_year, reference_month')
    .eq('company_id', companyId)
    .order('reference_year', { ascending: false })
    .order('reference_month', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !latestRun) return { payslips: [], competencia: null, companyInfo };

  const payslips = await fetchPersistedPayslips(companyId, latestRun.reference_year, latestRun.reference_month);
  return {
    payslips,
    competencia: `${String(latestRun.reference_month).padStart(2, '0')}/${latestRun.reference_year}`,
    companyInfo,
  };
}

export function useErpPayslips() {
  const { profile } = useAuth();

  const { data, isLoading } = useQuery<LatestPayrollExport>({
    queryKey: ['erp-latest-payslips', profile?.id],
    queryFn: () => fetchLatestClosedPayslips(profile!.id),
    enabled: Boolean(profile?.id),
  });

  return {
    payslips: data?.payslips ?? [],
    competencia: data?.competencia ?? null,
    companyInfo: data?.companyInfo ?? null,
    loading: isLoading,
  };
}
