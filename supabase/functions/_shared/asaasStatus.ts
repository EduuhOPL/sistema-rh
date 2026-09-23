/**
 * Traduz eventos de pagamento do Asaas para o efeito no nosso banco. Sem dependencia de Deno:
 * usado pela Edge Function asaas-webhook e testado direto pelo Vitest.
 */
export interface AsaasStatusMapping {
  /** null = evento nao muda o status da assinatura (ex.: pagamento so criado, ainda nao pago) */
  subscriptionStatus: 'ACTIVE' | 'PAST_DUE' | null;
  invoiceStatus: string;
  paid: boolean;
}

const MAPPING: Record<string, AsaasStatusMapping> = {
  PAYMENT_CONFIRMED: { subscriptionStatus: 'ACTIVE', invoiceStatus: 'PAID', paid: true },
  PAYMENT_RECEIVED: { subscriptionStatus: 'ACTIVE', invoiceStatus: 'PAID', paid: true },
  PAYMENT_OVERDUE: { subscriptionStatus: 'PAST_DUE', invoiceStatus: 'OVERDUE', paid: false },
  PAYMENT_DELETED: { subscriptionStatus: null, invoiceStatus: 'CANCELED', paid: false },
  PAYMENT_REFUNDED: { subscriptionStatus: null, invoiceStatus: 'REFUNDED', paid: false },
  PAYMENT_REFUND_REQUESTED: { subscriptionStatus: null, invoiceStatus: 'REFUND_REQUESTED', paid: false },
  PAYMENT_CREATED: { subscriptionStatus: null, invoiceStatus: 'PENDING', paid: false },
  PAYMENT_UPDATED: { subscriptionStatus: null, invoiceStatus: 'PENDING', paid: false },
};

/** Eventos fora desta lista (chargeback, analise de risco etc.) ficam so registrados como processados. */
export function mapAsaasEvent(eventName: string): AsaasStatusMapping | null {
  return MAPPING[eventName] ?? null;
}
