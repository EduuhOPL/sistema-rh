import { describe, it, expect } from 'vitest';
import {
  buildCanonicalPunchPayload,
  generateSHA256Hash,
  signTimePunch,
  verifyTimePunchSignature,
  SignedTimeLog,
} from '../../lib/crypto/pontoSignatureService';
import { TimeLog } from '../../types/rh';

interface AuditBlockResult {
  log_id: string;
  stored_signature_hash: string;
  computed_signature_hash: string;
  stored_previous_hash: string;
  expected_previous_hash: string;
  is_valid: boolean;
  status_reason: string;
}

/**
 * Simulação TypeScript do algoritmo de auditoria da função PostgreSQL `public.audit_time_log_chain`
 */
async function auditTimeLogChain(logs: TimeLog[]): Promise<AuditBlockResult[]> {
  const results: AuditBlockResult[] = [];
  let expectedPrev = 'GENESIS_BLOCK_2026';

  for (const log of logs) {
    const payload = buildCanonicalPunchPayload(log);
    const recomputed = await generateSHA256Hash(payload);

    let isValid = true;
    let statusReason = 'OK - Bloco íntegro e verificado';

    if (log.previous_hash !== expectedPrev) {
      isValid = false;
      statusReason = 'Quebra de encadeamento: previous_hash não corresponde ao signature_hash anterior';
    } else if (log.signature_hash !== recomputed) {
      isValid = false;
      statusReason = 'Assinatura inválida: signature_hash armazenado diverge do cálculo canônico SHA-256';
    }

    results.push({
      log_id: log.id,
      stored_signature_hash: log.signature_hash || '',
      computed_signature_hash: recomputed,
      stored_previous_hash: log.previous_hash || '',
      expected_previous_hash: expectedPrev,
      is_valid: isValid,
      status_reason: statusReason,
    });

    expectedPrev = log.signature_hash || recomputed;
  }

  return results;
}

describe('Auditoria Server-Side de Encadeamento de Ponto (Portaria 671 MTP / REP-P)', () => {
  it('deve auditar com 100% de sucesso uma cadeia contínua e válida de registros', async () => {
    // Bloco 1 - Entrada
    const raw1: TimeLog = {
      id: 'punch-001',
      user_id: 'user-audit-1',
      timestamp: '2026-08-26T08:00:00.000Z',
      created_at: '2026-08-26T08:00:00.000Z',
      type: 'ENTRADA',
      latitude: -23.5505,
      longitude: -46.6333,
      device_info: 'Chrome / Linux',
      previous_hash: 'GENESIS_BLOCK_2026',
    };
    const block1 = await signTimePunch(raw1);

    // Bloco 2 - Pausa Início
    const raw2: TimeLog = {
      id: 'punch-002',
      user_id: 'user-audit-1',
      timestamp: '2026-08-26T12:00:00.000Z',
      created_at: '2026-08-26T12:00:00.000Z',
      type: 'PAUSA_INICIO',
      latitude: -23.5505,
      longitude: -46.6333,
      device_info: 'Chrome / Linux',
      previous_hash: block1.hashSignature,
    };
    const block2 = await signTimePunch(raw2);

    // Bloco 3 - Pausa Fim
    const raw3: TimeLog = {
      id: 'punch-003',
      user_id: 'user-audit-1',
      timestamp: '2026-08-26T13:00:00.000Z',
      created_at: '2026-08-26T13:00:00.000Z',
      type: 'PAUSA_FIM',
      latitude: -23.5505,
      longitude: -46.6333,
      device_info: 'Chrome / Linux',
      previous_hash: block2.hashSignature,
    };
    const block3 = await signTimePunch(raw3);

    // Bloco 4 - Saída
    const raw4: TimeLog = {
      id: 'punch-004',
      user_id: 'user-audit-1',
      timestamp: '2026-08-26T17:00:00.000Z',
      created_at: '2026-08-26T17:00:00.000Z',
      type: 'SAIDA',
      latitude: -23.5505,
      longitude: -46.6333,
      device_info: 'Chrome / Linux',
      previous_hash: block3.hashSignature,
    };
    const block4 = await signTimePunch(raw4);

    const auditResults = await auditTimeLogChain([block1, block2, block3, block4]);

    expect(auditResults.length).toBe(4);
    expect(auditResults.every((r) => r.is_valid)).toBe(true);
    expect(auditResults[0].stored_previous_hash).toBe('GENESIS_BLOCK_2026');
    expect(auditResults[1].stored_previous_hash).toBe(block1.hashSignature);
    expect(auditResults[2].stored_previous_hash).toBe(block2.hashSignature);
    expect(auditResults[3].stored_previous_hash).toBe(block3.hashSignature);
  });

  it('deve detectar quebra de cadeia se um bloco intermediário for deletado ou alterado', async () => {
    const raw1: TimeLog = {
      id: 'punch-010',
      user_id: 'user-audit-2',
      timestamp: '2026-08-26T08:00:00.000Z',
      created_at: '2026-08-26T08:00:00.000Z',
      type: 'ENTRADA',
      previous_hash: 'GENESIS_BLOCK_2026',
    };
    const block1 = await signTimePunch(raw1);

    const raw2: TimeLog = {
      id: 'punch-011',
      user_id: 'user-audit-2',
      timestamp: '2026-08-26T12:00:00.000Z',
      created_at: '2026-08-26T12:00:00.000Z',
      type: 'SAIDA',
      previous_hash: block1.hashSignature,
    };
    const block2 = await signTimePunch(raw2);

    // Simula tentativa maliciosa de forjar previous_hash no bloco 2
    const tamperedBlock2: SignedTimeLog = {
      ...block2,
      previous_hash: 'FORGED_PREVIOUS_HASH_999',
    };

    const auditResults = await auditTimeLogChain([block1, tamperedBlock2]);
    expect(auditResults[0].is_valid).toBe(true);
    expect(auditResults[1].is_valid).toBe(false);
    expect(auditResults[1].status_reason).toContain('Quebra de encadeamento');
  });

  it('deve detectar falsificação do hash da assinatura quando os dados da batida divergem', async () => {
    const raw1: TimeLog = {
      id: 'punch-020',
      user_id: 'user-audit-3',
      timestamp: '2026-08-26T08:00:00.000Z',
      created_at: '2026-08-26T08:00:00.000Z',
      type: 'ENTRADA',
      previous_hash: 'GENESIS_BLOCK_2026',
    };
    const block1 = await signTimePunch(raw1);

    // Modifica o tipo sem recalcular a assinatura legítima
    const tamperedData: SignedTimeLog = {
      ...block1,
      type: 'SAIDA',
    };

    const auditResults = await auditTimeLogChain([tamperedData]);
    expect(auditResults[0].is_valid).toBe(false);
    expect(auditResults[0].status_reason).toContain('Assinatura inválida');
  });
});
