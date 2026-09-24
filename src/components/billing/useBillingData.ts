import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { BillingSettings, BillingTier } from '../../lib/billing/pricing';

export type SubscriptionState = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELED';

export const STATUS_LABEL: Record<SubscriptionState, string> = {
  TRIAL: 'Teste grátis',
  ACTIVE: 'Ativa',
  PAST_DUE: 'Em atraso',
  SUSPENDED: 'Suspensa',
  CANCELED: 'Cancelada',
};

export interface CompanyBilling {
  companyId: string;
  name: string;
  status: SubscriptionState | null;
  isExempt: boolean;
  blocked: boolean;
  trialEndsAt: string | null;
  graceUntil: string | null;
  employees: number;
  monthlyPriceCents: number;
  billingEmail: string | null;
  asaasCustomerId: string | null;
  asaasSubscriptionId: string | null;
}

export interface SyncRow {
  companyId: string;
  companyName: string;
  employees: number;
  expectedCents: number;
  currentCents: number | null;
  action: 'UPDATE' | 'OK' | 'SKIP';
  reason: string | null;
  applied: boolean;
  error: string | null;
}

export interface InvoiceRow {
  id: string;
  amountCents: number;
  status: string;
  dueDate: string | null;
  paidAt: string | null;
  invoiceUrl: string | null;
}

async function fetchSettings(): Promise<BillingSettings> {
  const { data, error } = await supabase.from('billing_settings').select('*').eq('id', true).single();
  if (error) throw error;
  return {
    is_configured: data.is_configured,
    min_price_cents: data.min_price_cents,
    min_included_employees: data.min_included_employees,
    tiers: (data.tiers ?? []) as BillingTier[],
    trial_days: data.trial_days,
    grace_days: data.grace_days,
    annual_months_free: data.annual_months_free,
  };
}

async function fetchOverview(): Promise<CompanyBilling[]> {
  const { data, error } = await supabase.rpc('owner_billing_overview');
  if (error) throw error;
  return ((data as any[]) ?? []).map((r) => ({
    companyId: r.company_id,
    name: r.nome_fantasia,
    status: r.status,
    isExempt: Boolean(r.is_exempt),
    blocked: Boolean(r.blocked),
    trialEndsAt: r.trial_ends_at,
    graceUntil: r.grace_until,
    employees: r.employees,
    monthlyPriceCents: r.monthly_price_cents,
    billingEmail: r.billing_email,
    asaasCustomerId: r.asaas_customer_id,
    asaasSubscriptionId: r.asaas_subscription_id,
  }));
}

async function fetchInvoices(): Promise<InvoiceRow[]> {
  const { data, error } = await supabase
    .from('billing_invoices')
    .select('id, amount_cents, status, due_date, paid_at, invoice_url')
    .order('created_at', { ascending: false })
    .limit(24);
  if (error) throw error;
  return (data ?? []).map((r: any) => ({
    id: r.id,
    amountCents: r.amount_cents,
    status: r.status,
    dueDate: r.due_date,
    paidAt: r.paid_at,
    invoiceUrl: r.invoice_url,
  }));
}

export function useBillingSettings() {
  return useQuery<BillingSettings>({ queryKey: ['billing-settings'], queryFn: fetchSettings, enabled: isSupabaseConfigured });
}

export function useBillingInvoices() {
  return useQuery<InvoiceRow[]>({ queryKey: ['billing-invoices'], queryFn: fetchInvoices, enabled: isSupabaseConfigured });
}

/** Painel do dono da plataforma: precos e assinaturas de todas as empresas. */
export function useBillingAdmin() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const settings = useBillingSettings();
  const overview = useQuery<CompanyBilling[]>({ queryKey: ['billing-overview'], queryFn: fetchOverview });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['billing-settings'] });
    queryClient.invalidateQueries({ queryKey: ['billing-overview'] });
  };

  const saveSettings = useMutation({
    mutationFn: async (s: BillingSettings) => {
      const { error } = await supabase
        .from('billing_settings')
        .update({
          is_configured: s.is_configured,
          min_price_cents: s.min_price_cents,
          min_included_employees: s.min_included_employees,
          tiers: s.tiers,
          trial_days: s.trial_days,
          grace_days: s.grace_days,
          annual_months_free: s.annual_months_free,
          updated_at: new Date().toISOString(),
          updated_by: profile?.id ?? null,
        })
        .eq('id', true);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const updateSubscription = useMutation({
    mutationFn: async (input: {
      companyId: string;
      patch: Partial<{ status: SubscriptionState; is_exempt: boolean; trial_ends_at: string | null; grace_until: string | null; billing_email: string | null }>;
    }) => {
      const { error } = await supabase
        .from('subscriptions')
        .update({ ...input.patch, updated_at: new Date().toISOString() })
        .eq('company_id', input.companyId);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const activateAsaas = useMutation({
    mutationFn: async (input: { companyId: string; billingEmail?: string }) => {
      const { data, error } = await supabase.functions.invoke('asaas-create-subscription', {
        body: { company_id: input.companyId, billing_email: input.billingEmail },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Não foi possível ativar a cobrança no Asaas.');
      return data;
    },
    onSuccess: refresh,
  });

  const syncAsaas = useMutation({
    mutationFn: async (apply: boolean): Promise<SyncRow[]> => {
      const { data, error } = await supabase.functions.invoke('asaas-sync-values', { body: { apply } });
      if (error) {
        let message = error.message;
        try {
          message = (await (error as any).context?.json?.())?.error || message;
        } catch { /* mantem a mensagem do SDK */ }
        throw new Error(message);
      }
      if (!data?.success) throw new Error(data?.error || 'Não foi possível sincronizar com o Asaas.');
      return data.items as SyncRow[];
    },
    onSuccess: (_rows, apply) => {
      if (apply) refresh();
    },
  });

  return {
    settings: settings.data,
    companies: overview.data ?? [],
    loading: settings.isLoading || overview.isLoading,
    error: (settings.error ?? overview.error) ? ((settings.error ?? overview.error) as Error).message : null,
    saveSettings: saveSettings.mutateAsync,
    updateSubscription: updateSubscription.mutateAsync,
    activateAsaas: activateAsaas.mutateAsync,
    syncAsaas: syncAsaas.mutateAsync,
  };
}
