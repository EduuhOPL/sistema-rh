import React from 'react';
import { Award } from 'lucide-react';
import { TrainingTrack, UserTrainingProgress } from './types';

interface TrainingCatalogListProps {
  trainings: TrainingTrack[];
  userProgress: Record<string, UserTrainingProgress>;
  selectedTrainingId?: string;
  onSelectTraining: (training: TrainingTrack) => void;
  onViewCertificate: (training: TrainingTrack, progress: UserTrainingProgress) => void;
}

export const TrainingCatalogList: React.FC<TrainingCatalogListProps> = ({
  trainings,
  userProgress,
  selectedTrainingId,
  onSelectTraining,
  onViewCertificate,
}) => (
  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
      Trilhas de Aprendizagem Disponíveis ({trainings.length})
    </h2>

    <div className="space-y-3">
      {trainings.map((t) => {
        const prog: UserTrainingProgress = userProgress[t.id] || { trainingId: t.id, progressPercent: 0, status: 'NOT_STARTED' };
        const isSelected = selectedTrainingId === t.id;

        return (
          <div
            key={t.id}
            onClick={() => onSelectTraining(t)}
            className={`p-4 rounded-xl border transition-all cursor-pointer ${
              isSelected ? 'bg-blue-50/60 border-accent ring-1 ring-accent shadow-sm' : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-bold text-accent bg-blue-50 px-2 py-0.5 rounded border border-blue-200">{t.category}</span>
              <span className="text-[11px] text-slate-500 font-mono">{t.workloadHours}h carga</span>
            </div>

            <h3 className="font-bold text-slate-800 text-sm mb-1">{t.title}</h3>
            <p className="text-xs text-slate-500 line-clamp-2 mb-3">{t.description}</p>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] font-semibold">
                <span className="text-slate-500">Progresso</span>
                <span className={prog.status === 'COMPLETED' ? 'text-emerald-600 font-mono font-bold' : 'text-accent font-mono font-bold'}>
                  {prog.progressPercent}%
                </span>
              </div>
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className={`h-full transition-all duration-500 ${prog.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-accent'}`}
                  style={{ width: `${prog.progressPercent}%` }}
                />
              </div>
            </div>

            {prog.status === 'COMPLETED' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onViewCertificate(t, prog);
                }}
                className="mt-3 w-full py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
              >
                <Award className="w-4 h-4 text-emerald-600" />
                <span>Visualizar Certificado Digital</span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
