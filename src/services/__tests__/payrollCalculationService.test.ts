import { describe, it, expect } from 'vitest';
import { PayrollCalculationService } from '../payrollCalculationService';

describe('PayrollCalculationService', () => {
  it('deve calcular o INSS progressivo corretamente para faixa salarial intermediária', () => {
    const result = PayrollCalculationService.calculateProgressiveINSS(5000.00);
    // Para R$ 5.000,00:
    // Faixa 1 (1518 * 0.075) = 113.85
    // Faixa 2 ((2793.88 - 1518) * 0.09) = 114.83
    // Faixa 3 ((4190.83 - 2793.88) * 0.12) = 167.63
    // Faixa 4 ((5000 - 4190.83) * 0.14) = 113.28
    // Total esperado aproximado ~ 509.59
    expect(result.inssDiscount).toBeGreaterThan(500);
    expect(result.inssDiscount).toBeLessThan(520);
    expect(result.effectiveRate).toBeGreaterThan(10);
  });

  it('deve respeitar o teto máximo do INSS para salários elevados', () => {
    const result = PayrollCalculationService.calculateProgressiveINSS(25000.00);
    expect(result.inssDiscount).toBe(951.63);
  });

  it('deve calcular o holerite completo com proventos, horas extras e FGTS 8%', () => {
    const payslip = PayrollCalculationService.computePayslip({
      userId: 'user-123',
      employeeName: 'Eduardo Souza',
      cpf: '123.456.789-00',
      cargo: 'Tech Lead',
      departamento: 'TI',
      baseSalary: 10000.00,
      dependentsCount: 1,
      overtimeHours50: 10,
    });

    expect(payslip.base_salary).toBe(10000.00);
    expect(payslip.total_earnings).toBeGreaterThan(10000.00);
    expect(payslip.net_salary).toBeLessThan(payslip.total_earnings);
    expect(payslip.fgts_amount).toBeGreaterThan(800.00); // 8% do bruto
    expect(payslip.items.length).toBeGreaterThanOrEqual(4);
  });
});
