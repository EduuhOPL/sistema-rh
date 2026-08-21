// ==============================================================================
// MOTOR DETERMINÍSTICO DE REGRAS DE NEGÓCIO E ALERTAS PREVENTIVOS DE RH
// 100% Explicável, Baseado em Regras Matemáticas e Conformidade CLT (Sem IA Caixa-Preta)
// ==============================================================================

export interface EmployeeRiskProfile {
  id: string;
  nome: string;
  departamento: string;
  cargo: string;
  horasExtrasUltimoMes: number; // h (ex: 14.5)
  mesesSemPromocaoOuReajuste: number; // meses (ex: 36)
  notaAvaliacaoPerformance: number; // 1 a 5 (ex: 2.4)
  diasParaVencerPeriodoConcessivoFerias: number; // dias (ex: 25)
  totalAtrasosNoMes: number; // ocorrências (ex: 4)
  totalAtestadosNoMes: number; // dias/ocorrências (ex: 2)
  salarioAtual: number;
  mediaSalarialCargo: number;
}

export type AlertSeverity = 'CRITICA' | 'ALTA' | 'MODERADA' | 'INFORMATIVA';

export interface BusinessRuleAlert {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  ruleCode: 'BURNOUT_RISK' | 'TURNOVER_RISK' | 'FERIAS_DOBRO_RISK' | 'ABSENTEISMO_RISK' | 'DISPARIDADE_SALARIAL';
  severity: AlertSeverity;
  titulo: string;
  criterioMatematico: string;
  baseLegalOuPolitica: string;
  acaoRecomendada: string;
  triggeredAt: string;
}

export class BusinessRuleAlertEngine {
  /**
   * Avalia um colaborador individual e retorna todos os alertas de regras de negócio acionados
   */
  public static evaluateEmployee(colaborador: EmployeeRiskProfile): BusinessRuleAlert[] {
    const alertas: BusinessRuleAlert[] = [];
    const now = new Date().toISOString();

    // --------------------------------------------------------------------------
    // REGRA 1: Risco de Burnout & Sobrecarga de Jornada (Art. 59 da CLT)
    // Critério: Mais de 10 horas extras acumuladas nos últimos 30 dias
    // --------------------------------------------------------------------------
    if (colaborador.horasExtrasUltimoMes > 10) {
      alertas.push({
        id: `alert-burnout-${colaborador.id}`,
        employeeId: colaborador.id,
        employeeName: colaborador.nome,
        department: colaborador.departamento,
        ruleCode: 'BURNOUT_RISK',
        severity: colaborador.horasExtrasUltimoMes > 20 ? 'CRITICA' : 'ALTA',
        titulo: 'Alerta de Sobrecarga e Risco de Fadiga (Burnout)',
        criterioMatematico: `Colaborador realizou ${colaborador.horasExtrasUltimoMes}h extras no mês (Limite de segurança: 10h).`,
        baseLegalOuPolitica: 'Artigo 59 da CLT & Norma Regulamentadora NR-17 (Ergonomia e Fadiga)',
        acaoRecomendada: 'Redistribuir demandas operacionais da equipe e agendar folga compensatória no banco de horas.',
        triggeredAt: now,
      });
    }

    // --------------------------------------------------------------------------
    // REGRA 2: Risco de Turnover Voluntário (Desmotivação & Estagnação)
    // Critério: Mais de 24 meses sem promoção E nota de performance inferior a 3.0
    // --------------------------------------------------------------------------
    if (colaborador.mesesSemPromocaoOuReajuste >= 24 && colaborador.notaAvaliacaoPerformance < 3.0) {
      alertas.push({
        id: `alert-turnover-${colaborador.id}`,
        employeeId: colaborador.id,
        employeeName: colaborador.nome,
        department: colaborador.departamento,
        ruleCode: 'TURNOVER_RISK',
        severity: 'ALTA',
        titulo: 'Risco Elevado de Evasão / Saída Voluntária',
        criterioMatematico: `${colaborador.mesesSemPromocaoOuReajuste} meses sem promoção/reajuste com avaliação recente de ${colaborador.notaAvaliacaoPerformance}/5.0.`,
        baseLegalOuPolitica: 'Política Interna de Retenção de Talentos & Plano de Carreira',
        acaoRecomendada: 'Agendar alinhamento 1-on-1 de carreira, revisão de metas de PDI e pesquisa de clima individual.',
        triggeredAt: now,
      });
    }

    // --------------------------------------------------------------------------
    // REGRA 3: Risco de Pagamento de Férias em Dobro (Art. 137 da CLT)
    // Critério: Menos de 45 dias para vencer o período concessivo de 12 meses
    // --------------------------------------------------------------------------
    if (colaborador.diasParaVencerPeriodoConcessivoFerias <= 45 && colaborador.diasParaVencerPeriodoConcessivoFerias > 0) {
      alertas.push({
        id: `alert-ferias-${colaborador.id}`,
        employeeId: colaborador.id,
        employeeName: colaborador.nome,
        department: colaborador.departamento,
        ruleCode: 'FERIAS_DOBRO_RISK',
        severity: colaborador.diasParaVencerPeriodoConcessivoFerias <= 20 ? 'CRITICA' : 'ALTA',
        titulo: 'Risco Iminente de Férias Vencidas (Férias em Dobro)',
        criterioMatematico: `Faltam apenas ${colaborador.diasParaVencerPeriodoConcessivoFerias} dias para vencer o período concessivo sem agendamento aprovado.`,
        baseLegalOuPolitica: 'Artigo 137 da CLT (Obrigatoriedade de pagamento da remuneração em dobro)',
        acaoRecomendada: 'Emitir aviso prévio de férias imediatamente com início em até 30 dias para evitar passivo financeiro.',
        triggeredAt: now,
      });
    }

    // --------------------------------------------------------------------------
    // REGRA 4: Absenteísmo & Frequência Irregular
    // Critério: Mais de 3 atrasos superiores a 15min OU 2+ atestados médicos no mês
    // --------------------------------------------------------------------------
    if (colaborador.totalAtrasosNoMes >= 3 || colaborador.totalAtestadosNoMes >= 2) {
      alertas.push({
        id: `alert-abs-${colaborador.id}`,
        employeeId: colaborador.id,
        employeeName: colaborador.nome,
        department: colaborador.departamento,
        ruleCode: 'ABSENTEISMO_RISK',
        severity: 'MODERADA',
        titulo: 'Oscilação Atípica de Frequência / Absenteísmo',
        criterioMatematico: `${colaborador.totalAtrasosNoMes} atrasos e ${colaborador.totalAtestadosNoMes} atestados médicos registrados no ciclo atual.`,
        baseLegalOuPolitica: 'Artigo 130 da CLT & Procedimento Interno de Frequência',
        acaoRecomendada: 'Verificar prontuário médico com o SESMT / Medicina do Trabalho e acolher o colaborador.',
        triggeredAt: now,
      });
    }

    // --------------------------------------------------------------------------
    // REGRA 5: Disparidade Salarial Injustificada (Art. 461 CLT)
    // Critério: Salário 20% abaixo da média do cargo sem diferença de senioridade
    // --------------------------------------------------------------------------
    if (colaborador.salarioAtual < colaborador.mediaSalarialCargo * 0.80) {
      const defasagem = Math.round((1 - colaborador.salarioAtual / colaborador.mediaSalarialCargo) * 100);
      alertas.push({
        id: `alert-disp-${colaborador.id}`,
        employeeId: colaborador.id,
        employeeName: colaborador.nome,
        department: colaborador.departamento,
        ruleCode: 'DISPARIDADE_SALARIAL',
        severity: 'MODERADA',
        titulo: 'Defasagem Salarial em Relação ao Cargo (Equiparação)',
        criterioMatematico: `Salário atual (R$ ${colaborador.salarioAtual.toFixed(2)}) está ${defasagem}% abaixo da mediana do cargo (R$ ${colaborador.mediaSalarialCargo.toFixed(2)}).`,
        baseLegalOuPolitica: 'Artigo 461 da CLT & Lei 14.611/2023 (Igualdade Salarial)',
        acaoRecomendada: 'Avaliar enquadramento na tabela de cargos e salários para evitar risco de ação trabalhista de equiparação.',
        triggeredAt: now,
      });
    }

    return alertas;
  }

  /**
   * Avalia a base completa de colaboradores e retorna lista consolidada de alertas ordenada por severidade
   */
  public static evaluateCompanyHeadcount(colaboradores: EmployeeRiskProfile[]): BusinessRuleAlert[] {
    const allAlerts: BusinessRuleAlert[] = [];
    for (const c of colaboradores) {
      allAlerts.push(...this.evaluateEmployee(c));
    }

    const severityWeight: Record<AlertSeverity, number> = {
      CRITICA: 4,
      ALTA: 3,
      MODERADA: 2,
      INFORMATIVA: 1,
    };

    return allAlerts.sort((a, b) => severityWeight[b.severity] - severityWeight[a.severity]);
  }
}
