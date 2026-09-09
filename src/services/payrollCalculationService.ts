// ==============================================================================
// MOTOR DE CÁLCULO TRABALHISTA E FOLHA DE PAGAMENTO (CLT + eSocial 2026)
// ==============================================================================

import { Payslip, PayslipItem } from '../types/rh';

export interface PayrollCalculationInput {
  userId: string;
  employeeName: string;
  cpf: string;
  cargo: string;
  departamento: string;
  baseSalary: number;
  dependentsCount?: number;
  overtimeHours50?: number;
  overtimeHours100?: number;
  nightShiftHours?: number;
  unjustifiedAbsencesDays?: number;
  customBonus?: number;
  medicalDeduction?: number;
  transportVoucherOptIn?: boolean;
}

export class PayrollCalculationService {
  /**
   * Tabela Progressiva do INSS 2026 (Portaria Interministerial MPS/MF)
   */
  public static calculateProgressiveINSS(grossSalary: number): { inssDiscount: number; effectiveRate: number } {
    const brackets = [
      { limit: 1518.00, rate: 0.075 },
      { limit: 2793.88, rate: 0.090 },
      { limit: 4190.83, rate: 0.120 },
      { limit: 8157.41, rate: 0.140 },
    ];

    let totalINSS = 0;
    let previousLimit = 0;

    for (const b of brackets) {
      if (grossSalary > previousLimit) {
        const taxableAmount = Math.min(grossSalary, b.limit) - previousLimit;
        totalINSS += taxableAmount * b.rate;
        previousLimit = b.limit;
      } else {
        break;
      }
    }

    // Teto máximo do INSS progressivo (soma exata das 4 faixas até R$ 8.157,41)
    const maxINSS = 951.63;
    const finalINSS = Math.min(totalINSS, maxINSS);
    const effectiveRate = grossSalary > 0 ? (finalINSS / grossSalary) * 100 : 0;

    return {
      inssDiscount: Number(finalINSS.toFixed(2)),
      effectiveRate: Number(effectiveRate.toFixed(2)),
    };
  }

  /**
   * Tabela Progressiva do IRRF (Imposto de Renda Retido na Fonte)
   */
  public static calculateIRRF(
    grossSalary: number,
    inssDiscount: number,
    dependentsCount: number = 0,
    alimonyDeduction: number = 0
  ): { irrfDiscount: number; irrfBase: number } {
    const deductionPerDependent = 189.59;
    const totalDependentDeduction = dependentsCount * deductionPerDependent;
    
    // Base de cálculo = Salário Bruto - INSS - Dependentes - Pensão
    const irrfBase = Math.max(0, grossSalary - inssDiscount - totalDependentDeduction - alimonyDeduction);

    let irrf = 0;
    if (irrfBase <= 2259.20) {
      irrf = 0;
    } else if (irrfBase <= 2826.65) {
      irrf = irrfBase * 0.075 - 169.44;
    } else if (irrfBase <= 3751.05) {
      irrf = irrfBase * 0.150 - 381.44;
    } else if (irrfBase <= 4664.68) {
      irrf = irrfBase * 0.225 - 662.77;
    } else {
      irrf = irrfBase * 0.275 - 896.00;
    }

    return {
      irrfDiscount: Number(Math.max(0, irrf).toFixed(2)),
      irrfBase: Number(irrfBase.toFixed(2)),
    };
  }

  /**
   * Cálculo Completo do Holerite Mensal (CLT)
   */
  public static computePayslip(
    input: PayrollCalculationInput,
    year: number = 2026,
    month: number = 8
  ): Payslip {
    const items: PayslipItem[] = [];
    const hourlyRate = input.baseSalary / 220; // Padrão CLT 220h/mês

    // 1. Provento: Salário Base
    items.push({
      rubric_code: '1000',
      description: 'Salário Base Contratual',
      item_type: 'PROVENTO',
      reference_quantity: 220,
      amount: input.baseSalary,
    });

    let totalEarnings = input.baseSalary;

    // 2. Provento: Horas Extras 50%
    let overtimeAmount50 = 0;
    if (input.overtimeHours50 && input.overtimeHours50 > 0) {
      overtimeAmount50 = Number((hourlyRate * 1.5 * input.overtimeHours50).toFixed(2));
      items.push({
        rubric_code: '1010',
        description: 'Horas Extras 50%',
        item_type: 'PROVENTO',
        reference_quantity: input.overtimeHours50,
        amount: overtimeAmount50,
      });
      totalEarnings += overtimeAmount50;
    }

    // 3. Provento: Horas Extras 100% (Feriados/Domingos)
    let overtimeAmount100 = 0;
    if (input.overtimeHours100 && input.overtimeHours100 > 0) {
      overtimeAmount100 = Number((hourlyRate * 2.0 * input.overtimeHours100).toFixed(2));
      items.push({
        rubric_code: '1020',
        description: 'Horas Extras 100%',
        item_type: 'PROVENTO',
        reference_quantity: input.overtimeHours100,
        amount: overtimeAmount100,
      });
      totalEarnings += overtimeAmount100;
    }

    // 3b. Provento: Adicional Noturno (mínimo de 20% s/ hora normal — CLT Art. 73)
    let nightShiftAmount = 0;
    if (input.nightShiftHours && input.nightShiftHours > 0) {
      nightShiftAmount = Number((hourlyRate * 0.20 * input.nightShiftHours).toFixed(2));
      items.push({
        rubric_code: '1040',
        description: 'Adicional Noturno (20%)',
        item_type: 'PROVENTO',
        reference_quantity: input.nightShiftHours,
        amount: nightShiftAmount,
      });
      totalEarnings += nightShiftAmount;
    }

    // 4. Provento: DSR sobre Horas Extras e Adicional Noturno (Descanso Semanal
    // Remunerado — Lei 605/1949). Calculado com o calendário real do mês de
    // referência (dias úteis = dias do mês - domingos; dias de descanso =
    // domingos do mês). Não considera feriados nacionais/estaduais/municipais,
    // que exigiriam um calendário de feriados externo — fora do escopo deste
    // cálculo.
    const variableEarningsForDSR = overtimeAmount50 + overtimeAmount100 + nightShiftAmount;
    if (variableEarningsForDSR > 0) {
      const daysInMonth = new Date(year, month, 0).getDate();
      let sundaysInMonth = 0;
      for (let day = 1; day <= daysInMonth; day++) {
        if (new Date(year, month - 1, day).getDay() === 0) sundaysInMonth++;
      }
      const businessDaysInMonth = daysInMonth - sundaysInMonth;

      const dsrAmount = businessDaysInMonth > 0
        ? Number(((variableEarningsForDSR / businessDaysInMonth) * sundaysInMonth).toFixed(2))
        : 0;

      items.push({
        rubric_code: '1030',
        description: 'D.S.R. sobre Horas Extras e Adicional Noturno',
        item_type: 'PROVENTO',
        reference_quantity: sundaysInMonth,
        amount: dsrAmount,
      });
      totalEarnings += dsrAmount;
    }

    // 5. Provento: Bônus ou Premiação
    if (input.customBonus && input.customBonus > 0) {
      items.push({
        rubric_code: '1050',
        description: 'Gratificação / Bônus Especial',
        item_type: 'PROVENTO',
        amount: input.customBonus,
      });
      totalEarnings += input.customBonus;
    }

    // 6. Desconto: Faltas Não Justificadas
    let totalDeductions = 0;
    if (input.unjustifiedAbsencesDays && input.unjustifiedAbsencesDays > 0) {
      const absenceAmount = Number(((input.baseSalary / 30) * input.unjustifiedAbsencesDays).toFixed(2));
      items.push({
        rubric_code: '9050',
        description: 'Faltas Injustificadas',
        item_type: 'DESCONTO',
        reference_quantity: input.unjustifiedAbsencesDays,
        amount: absenceAmount,
      });
      totalDeductions += absenceAmount;
    }

    // 7. Desconto: Vale Transporte (Máximo 6% do salário base)
    if (input.transportVoucherOptIn) {
      const vtAmount = Number((input.baseSalary * 0.06).toFixed(2));
      items.push({
        rubric_code: '9020',
        description: 'Desconto Vale Transporte (6%)',
        item_type: 'DESCONTO',
        reference_quantity: 6,
        amount: vtAmount,
      });
      totalDeductions += vtAmount;
    }

    // 7b. Desconto: Assistência Médica / Plano de Saúde
    if (input.medicalDeduction && input.medicalDeduction > 0) {
      items.push({
        rubric_code: '9030',
        description: 'Desconto Assistência Médica',
        item_type: 'DESCONTO',
        amount: input.medicalDeduction,
      });
      totalDeductions += input.medicalDeduction;
    }

    // 8. Desconto: INSS Progressivo
    const { inssDiscount, effectiveRate } = this.calculateProgressiveINSS(totalEarnings);
    items.push({
      rubric_code: '9000',
      description: 'INSS Previdência Social',
      item_type: 'DESCONTO',
      reference_quantity: effectiveRate,
      amount: inssDiscount,
    });
    totalDeductions += inssDiscount;

    // 9. Desconto: IRRF
    const { irrfDiscount, irrfBase } = this.calculateIRRF(
      totalEarnings,
      inssDiscount,
      input.dependentsCount || 0
    );
    if (irrfDiscount > 0) {
      items.push({
        rubric_code: '9010',
        description: 'IRRF s/ Salário',
        item_type: 'DESCONTO',
        amount: irrfDiscount,
      });
      totalDeductions += irrfDiscount;
    }

    // 10. Informativo: FGTS 8% (Não descontado do colaborador)
    const fgtsAmount = Number((totalEarnings * 0.08).toFixed(2));
    items.push({
      rubric_code: '8000',
      description: 'FGTS do Mês (Depósito Empresa 8%)',
      item_type: 'INFORMATIVA',
      reference_quantity: 8,
      amount: fgtsAmount,
    });

    const netSalary = Number((totalEarnings - totalDeductions).toFixed(2));

    return {
      id: `holerite_${input.userId}_${year}_${month}`,
      user_id: input.userId,
      employee_name: input.employeeName,
      employee_cpf: input.cpf,
      employee_cargo: input.cargo,
      employee_departamento: input.departamento,
      reference_year: year,
      reference_month: month,
      base_salary: input.baseSalary,
      total_earnings: Number(totalEarnings.toFixed(2)),
      total_deductions: Number(totalDeductions.toFixed(2)),
      net_salary: netSalary,
      inss_discount: inssDiscount,
      irrf_discount: irrfDiscount,
      fgts_amount: fgtsAmount,
      fgts_base: totalEarnings,
      inss_base: totalEarnings,
      irrf_base: irrfBase,
      items,
      created_at: new Date().toISOString(),
    };
  }

  /**
   * Gera um recibo de pagamento em texto simples para download (não é um PDF
   * real — não existe biblioteca de geração de PDF no projeto; é um recibo
   * de texto honesto em vez de fingir gerar um PDF que nunca é criado).
   */
  public static generateReceiptText(payslip: Payslip, companyName: string, companyCnpj: string): string {
    const lines: string[] = [];
    lines.push(companyName.toUpperCase());
    lines.push(`CNPJ: ${companyCnpj}`);
    lines.push('RECIBO DE PAGAMENTO DE SALÁRIO');
    lines.push(`Competência: ${String(payslip.reference_month).padStart(2, '0')}/${payslip.reference_year}`);
    lines.push('-'.repeat(60));
    lines.push(`Nome: ${payslip.employee_name}`);
    lines.push(`CPF: ${payslip.employee_cpf}`);
    lines.push(`Cargo: ${payslip.employee_cargo}`);
    lines.push(`Departamento: ${payslip.employee_departamento}`);
    lines.push('-'.repeat(60));
    lines.push('Cód.  Descrição                              Ref.     Valor');
    for (const item of payslip.items) {
      const sign = item.item_type === 'DESCONTO' ? '-' : '';
      lines.push(
        `${item.rubric_code.padEnd(6)}${item.description.padEnd(38)}${(item.reference_quantity ?? '').toString().padEnd(9)}${sign}R$ ${item.amount.toFixed(2)}`
      );
    }
    lines.push('-'.repeat(60));
    lines.push(`Total de Proventos: R$ ${payslip.total_earnings.toFixed(2)}`);
    lines.push(`Total de Descontos: R$ ${payslip.total_deductions.toFixed(2)}`);
    lines.push(`Valor Líquido: R$ ${payslip.net_salary.toFixed(2)}`);
    lines.push(`Base INSS: R$ ${payslip.inss_base.toFixed(2)} | Base IRRF: R$ ${payslip.irrf_base.toFixed(2)} | FGTS do Mês: R$ ${payslip.fgts_amount.toFixed(2)}`);
    return lines.join('\r\n');
  }

  /**
   * Gerador de XML/JSON para eSocial (Eventos S-1200 e S-1210)
   */
  public static generateESocialS1200(payslip: Payslip, companyCnpj: string): Record<string, any> {
    return {
      eSocial: {
        evtRemun: {
          id: `ID1${companyCnpj.replace(/\D/g, '')}${payslip.reference_year}${String(payslip.reference_month).padStart(2, '0')}00001`,
          ideEmpregador: { tpInsc: 1, nrInsc: companyCnpj.replace(/\D/g, '') },
          ideTrabalhador: {
            cpfTrab: payslip.employee_cpf.replace(/\D/g, ''),
            infoMV: { indMV: 1 },
          },
          dmDev: [
            {
              ideDmDev: `DEMO_${payslip.id}`,
              codRubr: payslip.items.map((i) => ({
                cod: i.rubric_code,
                dsc: i.description,
                tpRubr: i.item_type === 'PROVENTO' ? 1 : i.item_type === 'DESCONTO' ? 2 : 3,
                vlr: i.amount,
              })),
              basesApuracao: {
                baseINSS: payslip.inss_base,
                baseIRRF: payslip.irrf_base,
                baseFGTS: payslip.fgts_base,
                valorFGTS: payslip.fgts_amount,
              },
            },
          ],
        },
      },
    };
  }
}
