import { describe, it, expect } from 'vitest';
import {
  signTimePunch,
  verifyTimePunchSignature,
} from '../pontoSignatureService';
import { TimeLog } from '../../../types/rh';

describe('Assinatura Digital de Ponto (Portaria 671 MTP / REP-P)', () => {
  const sampleLog: TimeLog = {
    id: 'log-test-1',
    user_id: 'usr-101',
    timestamp: '2026-08-13T09:00:00.000Z',
    type: 'ENTRADA',
    latitude: -23.5505,
    longitude: -46.6333,
    device_info: 'Chrome / Windows',
    created_at: '2026-08-13T09:00:00.000Z',
  };

  it('deve gerar assinatura digital imutável com algoritmo SHA-256', async () => {
    const signed = await signTimePunch(sampleLog, 'SECRET_KEY_123');

    expect(signed.hashSignature).toBeDefined();
    expect(signed.hashSignature.length).toBe(64); // Tamanho em hex de hash SHA-256
    expect(signed.alg).toBe('SHA-256');
    expect(signed.signedAt).toBeDefined();
  });

  it('deve confirmar a integridade de um registro assinado e não modificado', async () => {
    const signed = await signTimePunch(sampleLog, 'SECRET_KEY_123');
    const isValid = await verifyTimePunchSignature(signed, 'SECRET_KEY_123');

    expect(isValid).toBe(true);
  });

  it('deve rejeitar registros cuja assinatura foi adulterada', async () => {
    const signed = await signTimePunch(sampleLog, 'SECRET_KEY_123');

    // Adultera o timestamp do log
    const tamperedLog = {
      ...signed,
      timestamp: '2026-08-13T10:00:00.000Z', // Horário alterado!
    };

    const isValid = await verifyTimePunchSignature(tamperedLog, 'SECRET_KEY_123');
    expect(isValid).toBe(false);
  });
});
