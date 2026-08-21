import { describe, it, expect } from 'vitest';
import { BusinessRuleAlertEngine, EmployeeRiskProfile } from '../businessRuleAlertEngine';

describe('Motor Determinístico de Regras e Alertas Trabalhistas (BusinessRuleAlertEngine)', () => {
  it('deve disparar alerta de Burnout quando horas extras excederem 10h no mês (Art. 59 CLT)', () => {
    const colaborador: EmployeeRiskProfile = {
      id: 'emp-01',
      nome: 'Lucas Mendes',
      departamento: 'Tecnologia',
      cargo: 'Engenheiro de Software',
      horasExtrasUltimoMes: 16.5, // > 10h
      mesesSemPromocaoOuReajuste: 12,
      notaAvaliacaoPerformance: 4.5,
      diasParaVencerPeriodoConcessivoFerias: 120,
      totalAtrasosNoMes: 0,
      totalAtestadosNoMes: 0,
      salarioAtual: 9000,
      mediaSalarialCargo: 9200,
    };

    const alerts = BusinessRuleAlertEngine.evaluateEmployee(colaborador);
    const burnoutAlert = alerts.find((a) => a.ruleCode === 'BURNOUT_RISK');

    expect(burnoutAlert).toBeDefined();
    expect(burnoutAlert?.severity).toBe('ALTA');
    expect(burnoutAlert?.baseLegalOuPolitica).toContain('Artigo 59 da CLT');
    expect(burnoutAlert?.criterioMatematico).toContain('16.5h extras');
  });

  it('deve disparar alerta de Risco de Férias em Dobro quando faltarem menos de 45 dias (Art. 137 CLT)', () => {
    const colaborador: EmployeeRiskProfile = {
      id: 'emp-02',
      nome: 'Juliana Costa',
      departamento: 'Comercial',
      cargo: 'Executiva de Contas',
      horasExtrasUltimoMes: 2,
      mesesSemPromocaoOuReajuste: 6,
      notaAvaliacaoPerformance: 4.0,
      diasParaVencerPeriodoConcessivoFerias: 18, // < 45 dias
      totalAtrasosNoMes: 0,
      totalAtestadosNoMes: 0,
      salarioAtual: 6000,
      mediaSalarialCargo: 6000,
    };

    const alerts = BusinessRuleAlertEngine.evaluateEmployee(colaborador);
    const feriasAlert = alerts.find((a) => a.ruleCode === 'FERIAS_DOBRO_RISK');

    expect(feriasAlert).toBeDefined();
    expect(feriasAlert?.severity).toBe('CRITICA'); // <= 20 dias é crítica
    expect(feriasAlert?.baseLegalOuPolitica).toContain('Artigo 137 da CLT');
  });

  it('deve disparar alerta de Turnover para estagnação de carreira com baixa performance', () => {
    const colaborador: EmployeeRiskProfile = {
      id: 'emp-03',
      nome: 'Roberto Alves',
      departamento: 'Operações',
      cargo: 'Analista de Logística',
      horasExtrasUltimoMes: 4,
      mesesSemPromocaoOuReajuste: 36, // >= 24 meses
      notaAvaliacaoPerformance: 2.2, // < 3.0
      diasParaVencerPeriodoConcessivoFerias: 200,
      totalAtrasosNoMes: 1,
      totalAtestadosNoMes: 0,
      salarioAtual: 4500,
      mediaSalarialCargo: 4600,
    };

    const alerts = BusinessRuleAlertEngine.evaluateEmployee(colaborador);
    const turnoverAlert = alerts.find((a) => a.ruleCode === 'TURNOVER_RISK');

    expect(turnoverAlert).toBeDefined();
    expect(turnoverAlert?.criterioMatematico).toContain('36 meses sem promoção');
  });
});
