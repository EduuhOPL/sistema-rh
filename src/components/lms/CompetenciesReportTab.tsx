import React from 'react';

const COMPETENCY_ROWS = [
  { name: 'Segurança da Informação & LGPD', category: 'Compliance & Legal', hours: 6, score: 98, level: 4 },
  { name: 'Liderança Estratégica & Feedback', category: 'Liderança', hours: 8, score: 92, level: 4 },
  { name: 'Arquitetura e Engenharia de Software', category: 'Técnica', hours: 4, score: 95, level: 5 },
  { name: 'Cultura Organizacional & Ética', category: 'Geral', hours: 2, score: 100, level: 5 },
];

export const CompetenciesReportTab: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
        <span className="text-[11px] font-bold text-slate-400 uppercase">Horas de Treinamento Acumuladas</span>
        <p className="text-xl font-extrabold text-slate-800 font-mono mt-1">18 Horas</p>
        <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">100% de conformidade com a meta anual</span>
      </div>
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
        <span className="text-[11px] font-bold text-slate-400 uppercase">Competências Desenvolvidas</span>
        <p className="text-xl font-extrabold text-purple-600 font-mono mt-1">6 Competências</p>
        <span className="text-[10px] text-slate-500 mt-0.5 block">Mapeadas com a Matriz de Carreira</span>
      </div>
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
        <span className="text-[11px] font-bold text-slate-400 uppercase">Acurácia Média nos Quizzes</span>
        <p className="text-xl font-extrabold text-accent font-mono mt-1">94.5%</p>
        <span className="text-[10px] text-slate-500 mt-0.5 block">Média de aprovação em primeira tentativa</span>
      </div>
    </div>

    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
      <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Proficiência Adquirida por Competência Organizacional</h3>

      <div className="space-y-4">
        {COMPETENCY_ROWS.map((c, idx) => (
          <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <div>
                <strong className="text-slate-800">{c.name}</strong>
                <span className="text-slate-400 text-[11px] block">
                  {c.category} • {c.hours} horas dedicadas
                </span>
              </div>
              <div className="text-right">
                <span className="font-bold text-accent font-mono">{c.score}% Acurácia</span>
                <span className="text-[10px] text-slate-500 block">Nível de Proficiência: {c.level}/5</span>
              </div>
            </div>
            <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
              <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${c.score}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
