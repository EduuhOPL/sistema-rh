import { describe, it, expect } from 'vitest';
import {
  signTimePunch,
  verifyTimePunchSignature,
  buildCanonicalPunchPayload,
  generateSHA256Hash,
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
    previous_hash: 'GENESIS_BLOCK_2026',
    created_at: '2026-08-13T09:00:00.000Z',
  };

  it('deve gerar assinatura digital imutável canônica SHA-256 sem segredos no client', async () => {
    const signed = await signTimePunch(sampleLog);

    expect(signed.hashSignature).toBeDefined();
    expect(signed.hashSignature.length).toBe(64); // Tamanho em hex de hash SHA-256
    expect(signed.alg).toBe('SHA-256');
    expect(signed.signedAt).toBeDefined();

    const expectedPayload = buildCanonicalPunchPayload(sampleLog);
    const expectedHash = await generateSHA256Hash(expectedPayload);
    expect(signed.hashSignature).toBe(expectedHash);
  });

  it('deve confirmar a integridade de um registro assinado e não modificado', async () => {
    const signed = await signTimePunch(sampleLog);
    const isValid = await verifyTimePunchSignature(signed);

    expect(isValid).toBe(true);
  });

  it('deve rejeitar registros cuja assinatura foi adulterada', async () => {
    const signed = await signTimePunch(sampleLog);

    // Adultera o timestamp do log
    const tamperedLog = {
      ...signed,
      timestamp: '2026-08-13T10:00:00.000Z', // Horário alterado!
    };

    const isValid = await verifyTimePunchSignature(tamperedLog);
    expect(isValid).toBe(false);
  });

  it('deve suportar assinatura com chave HMAC-SHA-256 para ambientes seguros de servidor', async () => {
    const secureServerKey = 'KMS_SERVER_SECRET_KEY_987';
    const signedHMAC = await signTimePunch(sampleLog, secureServerKey);

    expect(signedHMAC.hashSignature).toBeDefined();
    expect(signedHMAC.hashSignature.length).toBe(64);
    expect(signedHMAC.alg).toBe('HMAC-SHA-256');

    const isValid = await verifyTimePunchSignature(signedHMAC, secureServerKey);
    expect(isValid).toBe(true);

    const isInvalidWithWrongKey = await verifyTimePunchSignature(signedHMAC, 'WRONG_KEY');
    expect(isInvalidWithWrongKey).toBe(false);
  });

  it('deve garantir encadeamento de blocos imutável (blockchain-like chain)', async () => {
    const punch1 = await signTimePunch(sampleLog);

    const sampleLog2: TimeLog = {
      id: 'log-test-2',
      user_id: 'usr-101',
      timestamp: '2026-08-13T12:00:00.000Z',
      type: 'PAUSA_INICIO',
      latitude: -23.5505,
      longitude: -46.6333,
      device_info: 'Chrome / Windows',
      previous_hash: punch1.hashSignature,
      created_at: '2026-08-13T12:00:00.000Z',
    };

    const punch2 = await signTimePunch(sampleLog2);
    expect(punch2.previous_hash).toBe(punch1.hashSignature);
    expect(await verifyTimePunchSignature(punch2)).toBe(true);
  });
});
