// ==============================================================================
// MOTOR DE BENCHMARKING INTERNO MULTI-UNIDADE (FILIAIS E DEPARTAMENTOS)
// Comparação Estatística de KPIs, Identificação de Melhores Práticas e Insights
// ==============================================================================

export interface UnitBenchmarkMetrics {
  id: string;
  name: string;
  type: 'FILIAL' | 'DEPARTAMENTO' | 'REGIAO';
  headcount: number;
  taxaAbsenteismo: number; // % (ex: 2.1%)
  horasExtrasPorColaborador: number; // h (ex: 6.5h)
  enpsClima: number; // Score de -100 a +100 (ex: +72)
  taxaTurnover: number; // % anualizada (ex: 1.2%)
  custoMedioHeadcount: number; // R$ (ex: 9400.00)
  conclusaoTreinamentosLMS: number; // % (ex: 88.5%)
  paridadeSalarialGenero: number; // % (ex: 99.2%)
  scoreGeralPerformance: number; // 0 a 100 ponderado
}

export interface BenchmarkComparisonResult {
  unitA: UnitBenchmarkMetrics;
  unitB: UnitBenchmarkMetrics;
  differences: {
    kpi: string;
    label: string;
    valA: number;
    valB: number;
    diff: number;
    betterUnit: 'A' | 'B' | 'EQUAL';
    unitSymbol: string;
  }[];
  overallWinner: 'A' | 'B';
  aiRecommendations: string[];
}

export class InternalBenchmarkingService {
  /**
   * Base de Unidades e Departamentos para Benchmarking
   */
  public static getBenchmarkUnits(): UnitBenchmarkMetrics[] {
    return [
      {
        id: 'branch-sp-matriz',
        name: 'Matriz São Paulo (SP)',
        type: 'FILIAL',
        headcount: 94,
        taxaAbsenteismo: 1.8,
        horasExtrasPorColaborador: 7.2,
        enpsClima: 74,
        taxaTurnover: 0.9,
        custoMedioHeadcount: 9800.00,
        conclusaoTreinamentosLMS: 92.0,
        paridadeSalarialGenero: 99.1,
        scoreGeralPerformance: 94.5,
      },
      {
        id: 'branch-rj-filial',
        name: 'Filial Rio de Janeiro (RJ)',
        type: 'FILIAL',
        headcount: 38,
        taxaAbsenteismo: 3.4,
        horasExtrasPorColaborador: 14.8,
        enpsClima: 58,
        taxaTurnover: 2.4,
        custoMedioHeadcount: 8200.00,
        conclusaoTreinamentosLMS: 78.5,
        paridadeSalarialGenero: 97.5,
        scoreGeralPerformance: 81.2,
      },
      {
        id: 'branch-pr-curitiba',
        name: 'Filial Curitiba (PR)',
        type: 'FILIAL',
        headcount: 19,
        taxaAbsenteismo: 1.2,
        horasExtrasPorColaborador: 4.5,
        enpsClima: 82,
        taxaTurnover: 0.5,
        custoMedioHeadcount: 7600.00,
        conclusaoTreinamentosLMS: 96.0,
        paridadeSalarialGenero: 99.8,
        scoreGeralPerformance: 96.8,
      },
      {
        id: 'dept-tech',
        name: 'Tecnologia & TI',
        type: 'DEPARTAMENTO',
        headcount: 52,
        taxaAbsenteismo: 1.1,
        horasExtrasPorColaborador: 6.0,
        enpsClima: 84,
        taxaTurnover: 0.8,
        custoMedioHeadcount: 11500.00,
        conclusaoTreinamentosLMS: 94.5,
        paridadeSalarialGenero: 98.9,
        scoreGeralPerformance: 95.0,
      },
      {
        id: 'dept-sales',
        name: 'Comercial & Vendas',
        type: 'DEPARTAMENTO',
        headcount: 44,
        taxaAbsenteismo: 3.8,
        horasExtrasPorColaborador: 18.2,
        enpsClima: 62,
        taxaTurnover: 3.1,
        custoMedioHeadcount: 7900.00,
        conclusaoTreinamentosLMS: 81.0,
        paridadeSalarialGenero: 96.4,
        scoreGeralPerformance: 79.5,
      },
    ];
  }

  /**
   * Realiza a análise comparativa entre duas unidades/departamentos
   */
  public static compareUnits(unitAId: string, unitBId: string): BenchmarkComparisonResult {
    const units = this.getBenchmarkUnits();
    const unitA = units.find((u) => u.id === unitAId) || units[0];
    const unitB = units.find((u) => u.id === unitBId) || units[1];

    const differences = [
      {
        kpi: 'absenteismo',
        label: 'Taxa de Absenteísmo',
        valA: unitA.taxaAbsenteismo,
        valB: unitB.taxaAbsenteismo,
        diff: Number((unitA.taxaAbsenteismo - unitB.taxaAbsenteismo).toFixed(1)),
        betterUnit: (unitA.taxaAbsenteismo < unitB.taxaAbsenteismo ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: '%',
      },
      {
        kpi: 'horas_extras',
        label: 'Média de Horas Extras',
        valA: unitA.horasExtrasPorColaborador,
        valB: unitB.horasExtrasPorColaborador,
        diff: Number((unitA.horasExtrasPorColaborador - unitB.horasExtrasPorColaborador).toFixed(1)),
        betterUnit: (unitA.horasExtrasPorColaborador < unitB.horasExtrasPorColaborador ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: 'h/mês',
      },
      {
        kpi: 'enps',
        label: 'eNPS / Clima Organizacional',
        valA: unitA.enpsClima,
        valB: unitB.enpsClima,
        diff: Number((unitA.enpsClima - unitB.enpsClima).toFixed(0)),
        betterUnit: (unitA.enpsClima > unitB.enpsClima ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: 'pts',
      },
      {
        kpi: 'turnover',
        label: 'Taxa de Turnover',
        valA: unitA.taxaTurnover,
        valB: unitB.taxaTurnover,
        diff: Number((unitA.taxaTurnover - unitB.taxaTurnover).toFixed(1)),
        betterUnit: (unitA.taxaTurnover < unitB.taxaTurnover ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: '%',
      },
      {
        kpi: 'lms',
        label: 'Aderência a Treinamentos LMS',
        valA: unitA.conclusaoTreinamentosLMS,
        valB: unitB.conclusaoTreinamentosLMS,
        diff: Number((unitA.conclusaoTreinamentosLMS - unitB.conclusaoTreinamentosLMS).toFixed(1)),
        betterUnit: (unitA.conclusaoTreinamentosLMS > unitB.conclusaoTreinamentosLMS ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: '%',
      },
      {
        kpi: 'paridade',
        label: 'Equidade Salarial por Gênero',
        valA: unitA.paridadeSalarialGenero,
        valB: unitB.paridadeSalarialGenero,
        diff: Number((unitA.paridadeSalarialGenero - unitB.paridadeSalarialGenero).toFixed(1)),
        betterUnit: (unitA.paridadeSalarialGenero > unitB.paridadeSalarialGenero ? 'A' : 'B') as 'A' | 'B',
        unitSymbol: '%',
      },
    ];

    const overallWinner = unitA.scoreGeralPerformance >= unitB.scoreGeralPerformance ? 'A' : 'B';

    const aiRecommendations: string[] = [];
    if (Math.abs(unitA.horasExtrasPorColaborador - unitB.horasExtrasPorColaborador) > 5) {
      const highHE = unitA.horasExtrasPorColaborador > unitB.horasExtrasPorColaborador ? unitA.name : unitB.name;
      aiRecommendations.push(`Alerta de Sobrecarga: ${highHE} apresenta volume excessivo de horas extras. Recomenda-se redistribuição de demandas ou novas contratações.`);
    }

    if (Math.abs(unitA.enpsClima - unitB.enpsClima) > 15) {
      const lowClima = unitA.enpsClima < unitB.enpsClima ? unitA.name : unitB.name;
      aiRecommendations.push(`Oportunidade de Clima: Aplicar workshops de liderança e escuta ativa em ${lowClima} para elevar o engajamento.`);
    }

    aiRecommendations.push(`Melhor Prática Identificada: ${unitA.scoreGeralPerformance > unitB.scoreGeralPerformance ? unitA.name : unitB.name} lidera os indicadores gerais e pode atuar como mentora para processos operacionais.`);

    return {
      unitA,
      unitB,
      differences,
      overallWinner,
      aiRecommendations,
    };
  }
}
