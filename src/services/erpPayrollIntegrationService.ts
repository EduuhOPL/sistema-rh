// ==============================================================================
// HUB DE INTEGRAÇÃO COM ERPs DE FOLHA DE PAGAMENTO & BANCOS
// Suporte a TOTVS (Protheus & RM), SAP HCM, Senior, CNAB 240 e SEFIP
// ==============================================================================

import { Payslip } from '../types/rh';

export interface ERPExportItem {
  matricula: string;
  nome: string;
  cpf: string;
  centroCusto: string;
  codigoVerba: string; // Ex: 001 - Salário Base, 050 - Horas Extras 50%, 401 - INSS, 405 - IRRF
  descricaoVerba: string;
  tipo: 'PROVENTO' | 'DESCONTO' | 'BASE';
  referencia: number; // Quantidade de horas ou dias
  valor: number;
}

export class ERPPayrollIntegrationService {
  /**
   * Converte uma lista de holerites para o layout de importação de eventos do TOTVS Protheus / RM
   */
  public static generateTotvsEventsFile(payslips: Payslip[]): string {
    const lines: string[] = [];

    // Cabeçalho de lote
    lines.push(`## EXPORTACAO DE EVENTOS DE FOLHA PARA TOTVS - GERADO EM ${new Date().toISOString()}`);
    lines.push(`## MATRICULA;NOME;CPF;VERBA;TIPO;REFERENCIA;VALOR;COMPETENCIA`);

    for (const p of payslips) {
      const cleanCpf = (p.employee_cpf || '').replace(/\D/g, '');
      const comp = `${p.reference_year}-${String(p.reference_month).padStart(2, '0')}`;

      // 1. Salário Base (Verba 001)
      lines.push(`${p.user_id};${p.employee_name};${cleanCpf};001;P;30.00;${p.base_salary.toFixed(2)};${comp}`);

      // 2. Desconto INSS (Verba 401)
      if (p.inss_discount && p.inss_discount > 0) {
        lines.push(`${p.user_id};${p.employee_name};${cleanCpf};401;D;0.00;${p.inss_discount.toFixed(2)};${comp}`);
      }

      // 3. Desconto IRRF (Verba 405)
      if (p.irrf_discount && p.irrf_discount > 0) {
        lines.push(`${p.user_id};${p.employee_name};${cleanCpf};405;D;0.00;${p.irrf_discount.toFixed(2)};${comp}`);
      }

      // 4. Itens adicionais (Horas extras, DSR, Vales)
      if (p.items && p.items.length > 0) {
        for (const item of p.items) {
          const tipoCode = item.item_type === 'PROVENTO' ? 'P' : 'D';
          const ref = (item.reference_quantity || 0).toFixed(2);
          lines.push(`${p.user_id};${p.employee_name};${cleanCpf};${item.rubric_code};${tipoCode};${ref};${item.amount.toFixed(2)};${comp}`);
        }
      }
    }

    return lines.join('\r\n');
  }

  /**
   * Gera arquivo de Remessa Bancária CNAB 240 (Padrão FEBRABAN para Pagamento de Salários em Lote)
   */
  public static generateCnab240PayrollFile(
    payslips: Payslip[],
    companyCnpj: string = '12345678000190',
    companyName: string = 'ENTERPRISE TECH LTDA'
  ): string {
    const lines: string[] = [];
    const now = new Date();
    const dateFormatted = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const timeFormatted = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;

    // 1. Header de Arquivo (Registro 0)
    lines.push(`00100000         2${companyCnpj.padStart(14, '0')}${companyName.padEnd(30, ' ').slice(0, 30)}BANCO DO BRASIL S.A.          ${dateFormatted}${timeFormatted}00000108401600000                                                    `);

    // 2. Header de Lote (Registro 1)
    lines.push(`00100011C3001040 2${companyCnpj.padStart(14, '0')}PAGAMENTO SALARIO        ${companyName.padEnd(30, ' ').slice(0, 30)}AV PAULISTA 1000              SAO PAULO      01310100SP  `);

    // 3. Detalhe Segmento A (Registro 3) para cada colaborador
    let seq = 1;
    let totalNet = 0;

    for (const p of payslips) {
      const cleanCpf = (p.employee_cpf || '').replace(/\D/g, '').padStart(14, '0');
      const valCentavos = Math.round(p.net_salary * 100).toString().padStart(15, '0');
      totalNet += p.net_salary;

      lines.push(`00100013${String(seq).padStart(5, '0')}A00000103410000123456789 ${p.employee_name.padEnd(30, ' ').slice(0, 30)}${p.id.padEnd(20, ' ').slice(0, 20)}${dateFormatted}BRL${valCentavos}00000000000000000000000000000000000000000000000000000000000000000000000000000000`);
      seq++;
    }

    // 4. Trailer de Lote (Registro 5)
    const totalCentavos = Math.round(totalNet * 100).toString().padStart(18, '0');
    lines.push(`00100015         ${String(payslips.length + 2).padStart(6, '0')}${totalCentavos}000000000000000000                                                                                                                      `);

    // 5. Trailer de Arquivo (Registro 9)
    lines.push(`00199999         000001${String(payslips.length + 4).padStart(6, '0')}000000                                                                                                                                              `);

    return lines.join('\r\n');
  }

  /**
   * Gera formato JSON para integração com SAP ECC / S4HANA ou Senior HCM
   */
  public static generateSapHcmJSON(payslips: Payslip[]): string {
    const payload = {
      interfaceName: 'SAP_HCM_PAYROLL_INBOUND',
      generatedAt: new Date().toISOString(),
      companyCode: 'BR01',
      totalRecords: payslips.length,
      employees: payslips.map((p) => ({
        personnelNumber: p.user_id,
        cpf: (p.employee_cpf || '').replace(/\D/g, ''),
        fullName: p.employee_name,
        competence: `${p.reference_year}-${String(p.reference_month).padStart(2, '0')}`,
        grossSalary: p.total_earnings,
        netSalary: p.net_salary,
        inssDeduction: p.inss_discount,
        irrfDeduction: p.irrf_discount,
        fgtsContribution: p.fgts_amount,
        items: p.items.map((i) => ({
          rubricCode: i.rubric_code,
          description: i.description,
          type: i.item_type,
          amount: i.amount,
        })),
      })),
    };

    return JSON.stringify(payload, null, 2);
  }
}
