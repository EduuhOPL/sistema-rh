import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { PageHeader } from './ui/PageHeader';
import { StatTile } from './ui/StatTile';
import {
  Users,
  Scale,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import { useDiversityMetrics, useMyDiversityReport, MyDiversityReport } from './diversity/useDiversityData';

const EMPTY_REPORT: MyDiversityReport = {
  gender_identity: '',
  sexual_orientation: '',
  race_ethnicity: '',
  is_pcd: false,
  pcd_type: '',
};

export const DiversityInclusionScreen: React.FC = () => {
  const { profile } = useAuth();
  const { metrics, loading: loadingMetrics } = useDiversityMetrics();
  const { myReport, loading: loadingMyReport, submitReport } = useMyDiversityReport(profile?.id);
  const [form, setForm] = useState<MyDiversityReport>(EMPTY_REPORT);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const activeReport = myReport ?? (isEditing ? form : null);

  const handleStartEditing = () => {
    setForm(myReport ?? EMPTY_REPORT);
    setIsEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await submitReport(form);
      setIsEditing(false);
      setToast('Autodeclaração registrada com sucesso. Obrigado por contribuir com os indicadores de D&I!');
      setTimeout(() => setToast(null), 4000);
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível registrar a autodeclaração.');
      setTimeout(() => setToast(null), 4000);
    } finally {
      setIsSaving(false);
    }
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

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded text-xs flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Autodeclaração do colaborador */}
      <Card className="p-5 space-y-4">
        <h3 className="text-xs font-bold text-ink uppercase tracking-wider">Minha Autodeclaração</h3>

        {!loadingMyReport && !isEditing && (
          <div className="flex items-center justify-between">
            <p className="text-xs text-ink-muted">
              {myReport ? 'Você já enviou sua autodeclaração. Pode atualizá-la quando quiser.' : 'Você ainda não enviou sua autodeclaração voluntária.'}
            </p>
            <button
              onClick={handleStartEditing}
              className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors shrink-0"
            >
              {myReport ? 'Atualizar' : 'Preencher agora'}
            </button>
          </div>
        )}

        {isEditing && (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Identidade de Gênero</label>
                <select
                  value={form.gender_identity ?? ''}
                  onChange={(e) => setForm({ ...form, gender_identity: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                >
                  <option value="">Prefiro não informar</option>
                  <option value="Mulher Cis">Mulher Cis</option>
                  <option value="Mulher Trans">Mulher Trans</option>
                  <option value="Homem Cis">Homem Cis</option>
                  <option value="Homem Trans">Homem Trans</option>
                  <option value="Não-Binário">Não-Binário</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Raça / Etnia</label>
                <select
                  value={form.race_ethnicity ?? ''}
                  onChange={(e) => setForm({ ...form, race_ethnicity: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                >
                  <option value="">Prefiro não informar</option>
                  <option value="Branca">Branca</option>
                  <option value="Parda">Parda</option>
                  <option value="Preta">Preta</option>
                  <option value="Amarela">Amarela</option>
                  <option value="Indígena">Indígena</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Orientação Sexual</label>
                <select
                  value={form.sexual_orientation ?? ''}
                  onChange={(e) => setForm({ ...form, sexual_orientation: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                >
                  <option value="">Prefiro não informar</option>
                  <option value="Heterossexual">Heterossexual</option>
                  <option value="Homossexual">Homossexual</option>
                  <option value="Bissexual">Bissexual</option>
                  <option value="Outra">Outra</option>
                </select>
              </div>
              <div className="flex items-end gap-2 pb-2">
                <input
                  type="checkbox"
                  id="is_pcd"
                  checked={form.is_pcd}
                  onChange={(e) => setForm({ ...form, is_pcd: e.target.checked })}
                  className="w-4 h-4"
                />
                <label htmlFor="is_pcd" className="text-xs font-semibold text-ink">Sou pessoa com deficiência (PCD)</label>
              </div>
              {form.is_pcd && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-ink-muted mb-1">Tipo de Deficiência (opcional)</label>
                  <input
                    type="text"
                    value={form.pcd_type ?? ''}
                    onChange={(e) => setForm({ ...form, pcd_type: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-line">
              <button type="button" onClick={() => setIsEditing(false)} className="px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-app-raised rounded-md">
                Cancelar
              </button>
              <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors disabled:opacity-60">
                {isSaving ? 'Salvando...' : 'Salvar Autodeclaração'}
              </button>
            </div>
          </form>
        )}
      </Card>

      {loadingMetrics && <p className="text-xs text-ink-muted text-center py-8">Carregando indicadores...</p>}

      {!loadingMetrics && metrics && metrics.totalRespondents === 0 && (
        <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
          <p className="text-sm font-bold text-ink">Nenhuma autodeclaração registrada ainda.</p>
          <p className="text-xs text-ink-muted mt-1">Os indicadores aparecem aqui assim que colaboradores preencherem sua autodeclaração voluntária.</p>
        </div>
      )}

      {!loadingMetrics && metrics && metrics.totalRespondents > 0 && (
        <>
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
              subtext="Entre gestores/RH com autodeclaração"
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
              subtext="Cargos de Gestão e RH"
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
        </>
      )}
    </div>
  );
};

export default DiversityInclusionScreen;
