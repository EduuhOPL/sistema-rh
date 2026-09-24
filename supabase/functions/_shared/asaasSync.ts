/**
 * Decide, para cada assinatura, se o valor cobrado no Asaas precisa mudar para refletir o numero
 * ATUAL de colaboradores ativos (clausula de preco da minuta). Sem dependencia de Deno: testado no Vitest.
 * Regra de seguranca: na duvida NAO altera (nunca muda cobranca por suposicao).
 */
export type SyncAction = 'UPDATE' | 'OK' | 'SKIP';

export interface SyncInput {
  companyId: string;
  companyName: string;
  asaasSubscriptionId: string;
  employees: number;
  /** valor que o sistema calcula hoje, em centavos */
  expectedCents: number;
  /** valor atual da assinatura no Asaas, em centavos (null = nao foi possivel ler) */
  currentCents: number | null;
  /** status da assinatura no Asaas (ACTIVE, INACTIVE, EXPIRED...) */
  asaasStatus: string | null;
  isExempt: boolean;
}

export interface SyncItem extends SyncInput {
  action: SyncAction;
  reason: string | null;
}

export function planSync(input: SyncInput): SyncItem {
  const skip = (reason: string): SyncItem => ({ ...input, action: 'SKIP', reason });
  if (input.isExempt) return skip('empresa isenta');
  if (input.currentCents === null) return skip('não foi possível ler o valor atual no Asaas');
  if (input.asaasStatus !== 'ACTIVE') return skip(`assinatura no Asaas não está ativa (${input.asaasStatus ?? 'desconhecido'})`);
  if (!Number.isFinite(input.expectedCents) || input.expectedCents <= 0) return skip('valor calculado inválido ou zero');
  if (input.expectedCents === input.currentCents) return { ...input, action: 'OK', reason: null };
  return { ...input, action: 'UPDATE', reason: null };
}
