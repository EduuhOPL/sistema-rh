import { describe, expect, it } from 'vitest';
import { mapAsaasEvent } from '../asaasStatus';

describe('mapAsaasEvent', () => {
  it('confirmado/recebido ativa a assinatura e marca a fatura como paga', () => {
    for (const event of ['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED']) {
      expect(mapAsaasEvent(event)).toEqual({ subscriptionStatus: 'ACTIVE', invoiceStatus: 'PAID', paid: true });
    }
  });

  it('vencido poe a assinatura em atraso, sem marcar como pago', () => {
    expect(mapAsaasEvent('PAYMENT_OVERDUE')).toEqual({ subscriptionStatus: 'PAST_DUE', invoiceStatus: 'OVERDUE', paid: false });
  });

  it('estorno/exclusao nao mexe no status da assinatura', () => {
    expect(mapAsaasEvent('PAYMENT_REFUNDED')?.subscriptionStatus).toBeNull();
    expect(mapAsaasEvent('PAYMENT_DELETED')?.subscriptionStatus).toBeNull();
  });

  it('evento desconhecido devolve null (webhook so registra e ignora)', () => {
    expect(mapAsaasEvent('CHARGEBACK_REQUESTED')).toBeNull();
  });
});
