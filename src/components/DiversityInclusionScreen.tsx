import React from 'react';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { PageHeader } from './ui/PageHeader';
import { StatTile } from './ui/StatTile';
import {
  HeartHandshake,
  ShieldCheck,
  Users,
  Scale,
  Lock,
} from 'lucide-react';
import { DiversityMetricSummary } from '../types/rh';

export const DiversityInclusionScreen: React.FC = () => {
  const metrics: DiversityMetricSummary = {
    totalRespondents: 142,
    genderDistribution: [
      { category: 'Mulheres (Cis e Trans)', count: 68, percentage: 47.9 },
      { category: 'Homens (Cis e Trans)', count: 71, percentage: 50.0 },
      { category: 'Não-Binário / Outros', count: 3, percentage: 2.1 },
    ],
    raceDistribution: [
      { category: 'Branca', count: 74, percentage: 52.1 },
      { category: 'Parda', count: 48, percentage: 33.8 },
      { category: 'Preta', count: 16, percentage: 11.3 },
      { category: 'Amarela / Indígena', count: 4, percentage: 2.8 },
    ],
    pcdCount: 8,
    pcdPercentage: 5.6,
    femaleInLeadershipPercentage: 44.2,
    blackInLeadershipPercentage: 28.5,
    genderPayEquityRatio: 0.985,
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <PageHeader
        title="Diversidade, Equidade & Inclusão (D&I)"
        subtitle="Indicadores demográficos, representatividade em liderança e índice de equidade salarial sob conformidade LGPD"
        badge={<Badge variant="success" size="sm">Dados Anonimizados (LGPD)</Badge>}
      />

      {/* Aviso LGPD */}
      <div className="bg-app-raised border border-line p-4 rounded-xl text-xs text-ink-muted flex items-start gap-3">
        <Lock className="w-4 h-4 text-ink-faint mt-0.5 shrink-0" />
        <div>
          <strong className="text-ink">Proteção de Dados Pessoais Sensíveis:</strong> Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), todas as métricas demográficas de raça, orientação sexual e PCD são consolidadas em grupos estatísticos anônimos e alimentadas voluntariamente por autoatendimento.
        </div>
      </div>

      {/* KPIs de D&I */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Equidade Salarial (Gênero)"
          value={`${(metrics.genderPayEquityRatio * 100).toFixed(1)}%`}
          subtext="Paridade em cargos idênticos"
          status="ok"
        />
        <StatTile
          label="Mulheres na Liderança"
          value={`${metrics.femaleInLeadershipPercentage}%`}
          subtext="▲ +4.2% em relação ao ciclo anterior"
          status="neutral"
        />
        <StatTile
          label="Profissionais PCD"
          value={`${metrics.pcdPercentage}%`}
          subtext={`${metrics.pcdCount} colabs (Lei 8.213/91)`}
          status="ok"
        />
        <StatTile
          label="Negros na Liderança"
          value={`${metrics.blackInLeadershipPercentage}%`}
          subtext="Cargos de Gerência e Diretoria"
          status="accent"
        />
      </div>

      {/* Gráficos de Distribuição */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Distribuição de Gênero */}
        <Card className="p-5 space-y-4">
          <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            <span>Representatividade por Identidade de Gênero</span>
          </h3>

          <div className="space-y-3">
            {metrics.genderDistribution.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-ink">
                  <span>{item.category}</span>
                  <span className="font-mono tabular-nums text-ink-muted">{item.percentage}% ({item.count})</span>
                </div>
                <div className="w-full bg-app-raised h-2 rounded-full overflow-hidden border border-line">
                  <div
                    className="bg-accent h-2 rounded-full"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Distribuição por Raça e Etnia */}
        <Card className="p-5 space-y-4">
          <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
            <Scale className="w-4 h-4 text-accent" />
            <span>Representatividade por Raça e Etnia</span>
          </h3>

          <div className="space-y-3">
            {metrics.raceDistribution.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-ink">
                  <span>{item.category}</span>
                  <span className="font-mono tabular-nums text-ink-muted">{item.percentage}% ({item.count})</span>
                </div>
                <div className="w-full bg-app-raised h-2 rounded-full overflow-hidden border border-line">
                  <div
                    className="bg-accent h-2 rounded-full"
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default DiversityInclusionScreen;
