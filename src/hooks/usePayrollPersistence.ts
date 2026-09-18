import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { ESocialIntegrationService } from '../services/esocialIntegrationService';
import { logAuditEvent } from '../lib/audit/logAuditEvent';
import { Payslip } from '../types/rh';

function periodKey(year: number, month: number): string {
  return `${String(month).padStart(2, '0')}/${year}`;
}

export async function fetchOwnCompanyId(_userId: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  // Empresa ativa (para o dono da plataforma pode diferir da empresa de origem do perfil).
  const { data, error } = await supabase.rpc('current_user_company_id');
  if (error || !data) return null;
  return data as string;
}

export interface CompanyInfo {
  razaoSocial: string;
  cnpj: string;
}

export async function fetchCompanyInfo(companyId: string): Promise<CompanyInfo | null> {
  const { data, error } = await supabase.from('companies').select('razao_social, cnpj').eq('id', companyId).single();
  if (error || !data) return null;
  return { razaoSocial: data.razao_social, cnpj: data.cnpj };
}

async function fetchClosedPeriods(companyId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from('payroll_runs').select('reference_year, reference_month').eq('company_id', companyId);
  if (error) throw error;
  return new Set((data ?? []).map((r: any) => periodKey(r.reference_year, r.reference_month)));
}

export async function fetchPersistedPayslips(companyId: string, year: number, month: number): Promise<Payslip[]> {
  const { data: run } = await supabase
    .from('payroll_runs')
    .select('id')
    .eq('company_id', companyId)
    .eq('reference_year', year)
    .eq('reference_month', month)
    .maybeSingle();
  if (!run) return [];

  const { data: payslipRows, error } = await supabase
    .from('payslips')
    .select('*')
    .eq('payroll_run_id', run.id);
  if (error) throw error;

  // Nome/CPF vem da view profiles_detail (CPF so aparece para o proprio usuario ou gestor/RH).
  const userIds = [...new Set((payslipRows ?? []).map((p: any) => p.user_id))];
  const { data: profileRows, error: profilesError } = userIds.length
    ? await supabase.from('profiles_detail').select('id, full_name, cpf, cargo, departamento').in('id', userIds)
    : { data: [], error: null };
  if (profilesError) throw profilesError;
  const profileById = new Map((profileRows ?? []).map((r: any) => [r.id, r]));

  const payslipIds = (payslipRows ?? []).map((p: any) => p.id);
  const { data: itemRows, error: itemsError } = payslipIds.length
    ? await supabase.from('payslip_items').select('*').in('payslip_id', payslipIds)
    : { data: [], error: null };
  if (itemsError) throw itemsError;

  return (payslipRows ?? []).map((p: any) => ({
    id: p.id,
    company_id: p.company_id,
    user_id: p.user_id,
    employee_name: profileById.get(p.user_id)?.full_name ?? 'Colaborador',
    employee_cpf: profileById.get(p.user_id)?.cpf ?? '',
    employee_cargo: profileById.get(p.user_id)?.cargo ?? '',
    employee_departamento: profileById.get(p.user_id)?.departamento ?? '',
    reference_year: p.reference_year,
    reference_month: p.reference_month,
    base_salary: Number(p.base_salary),
    total_earnings: Number(p.total_earnings),
    total_deductions: Number(p.total_deductions),
    net_salary: Number(p.net_salary),
    inss_discount: Number(p.inss_discount),
    irrf_discount: Number(p.irrf_discount),
    fgts_amount: Number(p.fgts_amount),
    fgts_base: Number(p.fgts_base),
    inss_base: Number(p.inss_base),
    irrf_base: Number(p.irrf_base),
    items: (itemRows ?? [])
      .filter((i: any) => i.payslip_id === p.id)
      .map((i: any) => ({
        rubric_code: i.rubric_code,
        description: i.description,
        item_type: i.item_type,
        reference_quantity: i.reference_quantity != null ? Number(i.reference_quantity) : undefined,
        amount: Number(i.amount),
      })),
    created_at: p.created_at,
  }));
}

async function closePayrollPeriod(
  payslips: Payslip[],
  year: number,
  month: number,
  companyId: string,
  actorId?: string,
  actorEmail?: string
): Promise<void> {
  const { data: existing } = await supabase
    .from('payroll_runs')
    .select('id')
    .eq('company_id', companyId)
    .eq('reference_year', year)
    .eq('reference_month', month)
    .maybeSingle();
  if (existing) {
    throw new Error('Esta competência já foi fechada anteriormente.');
  }

  const totals = payslips.reduce(
    (acc, p) => ({
      totalGross: acc.totalGross + p.total_earnings,
      totalDiscounts: acc.totalDiscounts + p.total_deductions,
      totalNet: acc.totalNet + p.net_salary,
      totalFgts: acc.totalFgts + p.fgts_amount,
    }),
    { totalGross: 0, totalDiscounts: 0, totalNet: 0, totalFgts: 0 }
  );

  const { data: run, error: runError } = await supabase
    .from('payroll_runs')
    .insert({
      company_id: companyId,
      reference_year: year,
      reference_month: month,
      run_type: 'FOLHA_MENSAL',
      status: 'PROCESSADO',
      total_gross: totals.totalGross,
      total_discounts: totals.totalDiscounts,
      total_net: totals.totalNet,
      total_fgts: totals.totalFgts,
      employees_count: payslips.length,
      calculated_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (runError) throw runError;

  for (const p of payslips) {
    const { data: savedPayslip, error: payslipError } = await supabase
      .from('payslips')
      .insert({
        company_id: companyId,
        payroll_run_id: run.id,
        user_id: p.user_id,
        reference_year: year,
        reference_month: month,
        base_salary: p.base_salary,
        total_earnings: p.total_earnings,
        total_deductions: p.total_deductions,
        net_salary: p.net_salary,
        inss_discount: p.inss_discount,
        irrf_discount: p.irrf_discount,
        fgts_amount: p.fgts_amount,
        fgts_base: p.fgts_base,
        inss_base: p.inss_base,
        irrf_base: p.irrf_base,
      })
      .select('id')
      .single();
    if (payslipError) throw payslipError;

    const itemsToInsert = p.items.map((item) => ({
      payslip_id: savedPayslip.id,
      rubric_code: item.rubric_code,
      description: item.description,
      item_type: item.item_type,
      reference_quantity: item.reference_quantity ?? null,
      amount: item.amount,
    }));
    const { error: itemsError } = await supabase.from('payslip_items').insert(itemsToInsert);
    if (itemsError) throw itemsError;
  }

  if (actorId && actorEmail) {
    logAuditEvent({
      actorId,
      actorEmail,
      actionType: 'INSERT',
      targetResource: `Folha de Pagamento ${String(month).padStart(2, '0')}/${year}`,
      details: `Competência fechada com ${payslips.length} holerite(s) gerado(s).`,
    });
  }
}

function mapEsocialStatus(status: string): 'GERADO' | 'ENVIADO' | 'PROCESSADO_SUCESSO' | 'ERRO_VALIDACAO' {
  if (status === 'ACCEPTED') return 'PROCESSADO_SUCESSO';
  if (status === 'TRANSMITTED') return 'ENVIADO';
  if (status === 'ERROR' || status === 'REJECTED') return 'ERRO_VALIDACAO';
  return 'GERADO';
}

export interface TransmitPayrollSummary {
  total: number;
  accepted: number;
  pendingCertificate: number;
  errors: number;
}

async function transmitPayrollToEsocial(
  payslips: Payslip[],
  year: number,
  month: number,
  companyId: string
): Promise<TransmitPayrollSummary> {
  const referencePeriod = `${year}-${String(month).padStart(2, '0')}`;
  const summary: TransmitPayrollSummary = { total: payslips.length, accepted: 0, pendingCertificate: 0, errors: 0 };

  for (const p of payslips) {
    const generated = await ESocialIntegrationService.generateS1200ViaGateway({
      payslipId: p.id,
      userId: p.user_id,
      companyId,
    });
    const transmitted = await ESocialIntegrationService.transmitEvent(generated);
    const mappedStatus = mapEsocialStatus(transmitted.status);

    if (mappedStatus === 'PROCESSADO_SUCESSO') summary.accepted++;
    else if (mappedStatus === 'ERRO_VALIDACAO') summary.errors++;
    else summary.pendingCertificate++;

    await supabase.from('esocial_events').insert({
      company_id: companyId,
      event_type: 'S-1200',
      user_id: p.user_id,
      reference_period: referencePeriod,
      status: mappedStatus,
      receipt_number: transmitted.receiptProtocol ?? null,
      payload_json: { xml: transmitted.xmlPayload, responseMessage: transmitted.responseMessage },
      error_message: mappedStatus === 'ERRO_VALIDACAO' ? transmitted.responseMessage ?? null : null,
    });
  }

  return summary;
}

export function usePayrollPersistence(userId: string | undefined, userEmail: string | undefined, year: number, month: number) {
  const queryClient = useQueryClient();

  const companyIdQuery = useQuery<string | null>({
    queryKey: ['own-company-id-payroll', userId],
    queryFn: () => fetchOwnCompanyId(userId as string),
    enabled: Boolean(userId),
  });
  const companyId = companyIdQuery.data ?? undefined;

  const companyInfoQuery = useQuery<CompanyInfo | null>({
    queryKey: ['company-info', companyId],
    queryFn: () => fetchCompanyInfo(companyId as string),
    enabled: Boolean(companyId),
  });

  const closedPeriodsQuery = useQuery<Set<string>>({
    queryKey: ['payroll-closed-periods', companyId],
    queryFn: () => fetchClosedPeriods(companyId as string),
    enabled: Boolean(companyId),
  });

  const isCurrentPeriodClosed = closedPeriodsQuery.data?.has(periodKey(year, month)) ?? false;

  const persistedPayslipsQuery = useQuery<Payslip[]>({
    queryKey: ['persisted-payslips', companyId, year, month],
    queryFn: () => fetchPersistedPayslips(companyId as string, year, month),
    enabled: Boolean(companyId) && isCurrentPeriodClosed,
  });

  const closePeriodMutation = useMutation({
    mutationFn: (payslips: Payslip[]) => {
      if (!companyId) throw new Error('Não foi possível identificar a empresa do usuário.');
      return closePayrollPeriod(payslips, year, month, companyId, userId, userEmail);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-closed-periods', companyId] });
      queryClient.invalidateQueries({ queryKey: ['persisted-payslips', companyId, year, month] });
    },
  });

  const transmitEsocialMutation = useMutation({
    mutationFn: (payslips: Payslip[]) => {
      if (!companyId) throw new Error('Não foi possível identificar a empresa do usuário.');
      return transmitPayrollToEsocial(payslips, year, month, companyId);
    },
  });

  return {
    companyInfo: companyInfoQuery.data ?? null,
    isCurrentPeriodClosed,
    closedPeriods: closedPeriodsQuery.data ?? new Set<string>(),
    persistedPayslips: persistedPayslipsQuery.data ?? [],
    loadingPersistedPayslips: persistedPayslipsQuery.isLoading,
    closePayrollPeriod: closePeriodMutation.mutateAsync,
    isClosingPeriod: closePeriodMutation.isPending,
    transmitToEsocial: transmitEsocialMutation.mutateAsync,
    isTransmittingEsocial: transmitEsocialMutation.isPending,
  };
}
