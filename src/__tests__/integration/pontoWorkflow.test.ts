import { describe, it, expect, beforeEach } from 'vitest';
import { signTimePunch, verifyTimePunchSignature } from '../../lib/crypto/pontoSignatureService';
import { TimeLog } from '../../types/rh';
import { PayrollCalculationService } from '../../services/payrollCalculationService';

describe('Teste de Integração: Ciclo de Vida do Ponto, Assinatura Portaria 671 & Folha', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('deve registrar o ponto, assinar criptograficamente com SHA-256 e validar integridade', async () => {
    const rawPunch1: TimeLog = {
      id: 'log-int-001',
      user_id: 'user-eduardo-01',
      timestamp: '2026-08-21T08:00:00.000Z',
      type: 'ENTRADA',
      latitude: -23.55052,
      longitude: -46.633308,
      device_info: 'Chrome 128 / Windows',
      created_at: '2026-08-21T08:00:00.000Z',
    };

    // 1. Assina a primeira batida
    const signed1 = await signTimePunch(rawPunch1);
    expect(signed1.hashSignature).toBeDefined();
    expect(signed1.hashSignature.length).toBe(64); // SHA-256 tem 64 caracteres hex

    // 2. Valida a integridade da assinatura
    const isValid1 = await verifyTimePunchSignature(signed1);
    expect(isValid1).toBe(true);

    // 3. Registra a segunda batida (Saída)
    const rawPunch2: TimeLog = {
      id: 'log-int-002',
      user_id: 'user-eduardo-01',
      timestamp: '2026-08-21T18:00:00.000Z',
      type: 'SAIDA',
      latitude: -23.55052,
      longitude: -46.633308,
      device_info: 'Chrome 128 / Windows',
      created_at: '2026-08-21T18:00:00.000Z',
    };

    const signed2 = await signTimePunch(rawPunch2);
    expect(signed2.hashSignature).toBeDefined();
    expect(await verifyTimePunchSignature(signed2)).toBe(true);
  });

  it('deve detectar tentativa de adulteração de batida de ponto (Anti-Fraude)', async () => {
    const rawPunch: TimeLog = {
      id: 'log-int-003',
      user_id: 'user-eduardo-01',
      timestamp: '2026-08-21T09:00:00.000Z',
      type: 'ENTRADA',
      latitude: -23.55052,
      longitude: -46.633308,
      created_at: '2026-08-21T09:00:00.000Z',
    };

    const signed = await signTimePunch(rawPunch);

    // Simula tentativa maliciosa de alterar o horário da batida após assinada
    const tamperedPunch = {
      ...signed,
      timestamp: '2026-08-21T08:00:00.000Z', // Alterou para 08:00
    };

    const isValid = await verifyTimePunchSignature(tamperedPunch);
    expect(isValid).toBe(false); // Fraude detectada com sucesso!
  });

  it('deve integrar insumos de ponto com o motor de cálculo da folha de pagamento', () => {
    // Colaborador com 10 horas extras 50% apuradas no espelho de ponto
    const computedPayslip = PayrollCalculationService.computePayslip({
      userId: 'user-eduardo-01',
      employeeName: 'Eduardo Souza',
      cpf: '123.456.789-00',
      cargo: 'Engenheiro de Software',
      departamento: 'TI',
      baseSalary: 8000.00,
      dependentsCount: 1,
      overtimeHours50: 10,
      transportVoucherOptIn: true,
    });

    expect(computedPayslip.base_salary).toBe(8000.00);
    expect(computedPayslip.total_earnings).toBeGreaterThan(8000.00); // Salário Base + Horas Extras + DSR
    expect(computedPayslip.inss_discount).toBeGreaterThan(0);
    expect(computedPayslip.irrf_discount).toBeGreaterThan(0);
    expect(computedPayslip.net_salary).toBeGreaterThan(0);
    expect(computedPayslip.net_salary).toBeLessThan(computedPayslip.total_earnings);
    expect(computedPayslip.fgts_amount).toBeGreaterThan(640); // 8% do bruto
  });
});
