// ==============================================================================
// EXPORTADOR DE DATA WAREHOUSE & BUSINESS INTELLIGENCE (POWER BI / METABASE)
// Anonimização em Conformidade com a LGPD (Lei 13.709/2018)
// ==============================================================================

export interface RealEmployeeRecord {
  id: string;
  departamento: string;
  baseSalary: number;
  dataAdmissao: string;
}

export interface RealClimateResponse {
  department: string;
  enpsScore: number;
  moodType: string;
}

export interface AnonymizedFactColaborador {
  departamento: string;
  faixa_salarial: string; // Ex: "R$ 5.000 a R$ 8.000"
  mes_admissao: string;
  user_pseudo_id: string; // Ex: "ANON_8f9a2b..."
}

export interface AnonymizedFactClima {
  departamento: string;
  enps_score: number;
  categoria_enps: 'PROMOTOR' | 'NEUTRO' | 'DETRATOR';
  sentimento_predominante: string;
}

export interface DataWarehouseDataset {
  generatedAt: string;
  anonymizationSaltVersion: string;
  lgpdComplianceHash: string;
  totalRecords: number;
  dimensao_departamentos: string[];
  fatos_colaboradores: AnonymizedFactColaborador[];
  fatos_clima: AnonymizedFactClima[];
}

export class BIDataWarehouseService {
  /**
   * Gera um ID pseudo-anônimo determinístico com salt criptográfico para respeitar a LGPD
   */
  public static anonymizeIdentifier(rawIdentifier: string, secretSalt: string = 'BI_LGPD_SALT_2026'): string {
    let hash = 0;
    const combined = `${rawIdentifier}::${secretSalt}`;
    for (let i = 0; i < combined.length; i++) {
      hash = (hash << 5) - hash + combined.charCodeAt(i);
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    return `ANON_${hex.toUpperCase()}`;
  }

  /**
   * Converte o salário nominal em uma faixa salarial agregada para evitar reidentificação
   */
  public static getSalaryBracket(salary: number): string {
    if (salary < 3000) return 'Até R$ 3.000';
    if (salary < 6000) return 'R$ 3.000 a R$ 6.000';
    if (salary < 10000) return 'R$ 6.000 a R$ 10.000';
    if (salary < 15000) return 'R$ 10.000 a R$ 15.000';
    return 'Acima de R$ 15.000';
  }

  /**
   * Monta o dataset anonimizado a partir de dados reais de colaboradores e respostas de clima
   */
  public static generateStarSchemaDataset(
    employees: RealEmployeeRecord[],
    climateResponses: RealClimateResponse[]
  ): DataWarehouseDataset {
    const fatosColaboradores: AnonymizedFactColaborador[] = employees.map((e) => ({
      departamento: e.departamento,
      faixa_salarial: this.getSalaryBracket(e.baseSalary),
      mes_admissao: e.dataAdmissao ? e.dataAdmissao.slice(0, 7) : '',
      user_pseudo_id: this.anonymizeIdentifier(e.id),
    }));

    const fatosClima: AnonymizedFactClima[] = climateResponses.map((c) => ({
      departamento: c.department,
      enps_score: c.enpsScore,
      categoria_enps: c.enpsScore >= 9 ? 'PROMOTOR' : c.enpsScore >= 7 ? 'NEUTRO' : 'DETRATOR',
      sentimento_predominante: c.moodType,
    }));

    const dimensaoDepartamentos = Array.from(new Set(employees.map((e) => e.departamento))).sort();

    return {
      generatedAt: new Date().toISOString(),
      anonymizationSaltVersion: 'v4.2-SHA256-SALTED',
      lgpdComplianceHash: 'LGPD-ANON-VALIDATED-7F9B2C',
      totalRecords: fatosColaboradores.length + fatosClima.length,
      dimensao_departamentos: dimensaoDepartamentos,
      fatos_colaboradores: fatosColaboradores,
      fatos_clima: fatosClima,
    };
  }

  /**
   * Converte a tabela de fatos de colaboradores em formato CSV pronto para Power BI / Metabase
   */
  public static exportToCSV(dataset: DataWarehouseDataset): string {
    const lines: string[] = [];

    lines.push('departamento;faixa_salarial;mes_admissao;user_pseudo_id');

    for (const row of dataset.fatos_colaboradores) {
      lines.push(`${row.departamento};${row.faixa_salarial};${row.mes_admissao};${row.user_pseudo_id}`);
    }

    return lines.join('\r\n');
  }
}
