import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ShieldCheck, Scale, ArrowRight } from 'lucide-react';
import { BusinessRuleAlertEngine, EmployeeRiskProfile } from '../../services/businessRuleAlertEngine';

export interface AIPredictiveInsightsCardProps {
  onTabChange?: (tab: any) => void;
}

export const AIPredictiveInsightsCard: React.FC<AIPredictiveInsightsCardProps> = ({ onTabChange }) => {
  const sampleEmployees: EmployeeRiskProfile[] = [
    {
      id: 'emp-01',
      nome: 'Eduardo Souza',
      departamento: 'Tecnologia da Informação',
      cargo: 'Engenheiro de Software',
      horasExtrasUltimoMes: 34,
      mesesSemPromocaoOuReajuste: 12,
      notaAvaliacaoPerformance: 4.8,
      diasParaVencerPeriodoConcessivoFerias: 180,
      totalAtrasosNoMes: 0,
      totalAtestadosNoMes: 0,
      salarioAtual: 9500,
      mediaSalarialCargo: 9500,
    },
    {
      id: 'emp-02',
      nome: 'Mariana Oliveira',
      departamento: 'Recursos Humanos',
      cargo: 'Analista de DP',
      horasExtrasUltimoMes: 18,
      mesesSemPromocaoOuReajuste: 30,
      notaAvaliacaoPerformance: 2.8,
      diasParaVencerPeriodoConcessivoFerias: 22,
      totalAtrasosNoMes: 1,
      totalAtestadosNoMes: 0,
      salarioAtual: 5200,
      mediaSalarialCargo: 5400,
    },
  ];

  const alerts = BusinessRuleAlertEngine.evaluateCompanyHeadcount(sampleEmployees);

  return (
    <Card
      header={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-soft border border-accent/20 flex items-center justify-center text-accent">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                Motor de Regras & Alertas Preventivos de RH
                <span className="text-[10px] bg-accent-soft text-accent font-bold px-2 py-0.5 rounded border border-accent/20">
                  Auditável (CLT / MTP)
                </span>
              </h3>
              <p className="text-xs text-ink-muted font-normal">
                Alertas preditivos matemáticos e explicáveis sobre Burnout, Turnover e Férias em Dobro
              </p>
            </div>
          </div>

          <Badge variant="info" size="sm">
            {alerts.length} Alertas Ativos
          </Badge>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Banner de Governança & Explicabilidade */}
        <div className="p-3.5 bg-app-raised border border-line rounded-xl text-xs text-ink flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-accent flex-shrink-0" />
            <div>
              <span className="text-ink font-bold">Critérios Transparentes e Determinísticos:</span>
              <p className="text-ink-muted mt-0.5 font-normal">
                Cada alerta do Grid RH é disparado por regras determinísticas baseadas na legislação trabalhista (Art. 59 e 137 da CLT) com fórmulas matemáticas comprováveis.
              </p>
            </div>
          </div>
        </div>

        {/* Lista de Alertas por Regra */}
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="p-4 bg-app-surface border border-line rounded-xl shadow-sm hover:border-line-strong transition-all space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={alert.severity === 'CRITICA' ? 'danger' : alert.severity === 'ALTA' ? 'warning' : 'info'} size="sm">
                    {alert.severity}
                  </Badge>
                  <span className="text-xs font-bold text-ink">{alert.titulo}</span>
                </div>
                <span className="text-[11px] font-bold text-accent">{alert.employeeName} &bull; {alert.department}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                <div className="p-2.5 bg-app-raised rounded border border-line">
                  <span className="text-[10px] font-bold text-ink-faint uppercase block">Critério Matemático:</span>
                  <span className="text-ink font-medium">{alert.criterioMatematico}</span>
                </div>
                <div className="p-2.5 bg-app-raised rounded border border-line">
                  <span className="text-[10px] font-bold text-ink-faint uppercase block">Base Legal / Política:</span>
                  <span className="text-ink font-medium">{alert.baseLegalOuPolitica}</span>
                </div>
              </div>

              <div className="pt-1.5 flex items-center gap-2 text-xs font-semibold text-accent">
                <ArrowRight className="w-3.5 h-3.5 text-accent" />
                <span>Ação Recomendada: {alert.acaoRecomendada}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};

export default AIPredictiveInsightsCard;
