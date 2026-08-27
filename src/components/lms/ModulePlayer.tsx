import React from 'react';
import { Download, FileText, PenTool, Video } from 'lucide-react';
import { TrainingTrack, XAPIStatement } from './types';

interface ModulePlayerProps {
  training: TrainingTrack;
  activeModuleIndex: number;
  onSelectModule: (index: number) => void;
  selectedAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  quizScore: number | null;
  onSubmitQuiz: (e: React.FormEvent) => void;
  xapiStatements: XAPIStatement[];
  onSimulateXAPI: () => void;
}

export const ModulePlayer: React.FC<ModulePlayerProps> = ({
  training,
  activeModuleIndex,
  onSelectModule,
  selectedAnswers,
  onSelectAnswer,
  quizScore,
  onSubmitQuiz,
  xapiStatements,
  onSimulateXAPI,
}) => {
  const currentModule = training.modules[activeModuleIndex];

  return (
    <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-800">{training.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Módulo {activeModuleIndex + 1} de {training.modules.length}:{' '}
            <span className="text-accent font-bold">{currentModule?.title}</span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          {training.modules.map((mod, idx) => (
            <button
              key={mod.id}
              onClick={() => onSelectModule(idx)}
              className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all ${
                activeModuleIndex === idx ? 'bg-accent text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* PLAYER DE VÍDEO */}
      <div className="aspect-video w-full bg-slate-900 rounded-xl overflow-hidden border border-slate-200 shadow-sm relative">
        {currentModule?.videoUrl ? (
          <iframe
            src={currentModule.videoUrl}
            title={currentModule.title}
            className="w-full h-full border-none"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
            <Video className="w-8 h-8 text-slate-400" />
            <p className="text-xs font-semibold">Vídeo demonstrativo do treinamento</p>
          </div>
        )}
      </div>

      {/* RECURSO PDF APOSTILA */}
      {currentModule?.pdfUrl && (
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-indigo-600" />
            <div>
              <span className="text-xs font-bold text-slate-800 block">Material de Apoio (PDF)</span>
              <span className="text-[11px] text-slate-500">Baixe a apostila complementar do módulo</span>
            </div>
          </div>
          <a
            href={currentModule.pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      )}

      {/* QUESTIONÁRIO DE FIXAÇÃO */}
      {currentModule?.quiz && (
        <form onSubmit={onSubmitQuiz} className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
              <PenTool className="w-4 h-4 text-indigo-600" />
              <span>Questionário de Fixação do Módulo</span>
            </h3>
            <span className="text-xs text-amber-600 font-bold">Nota mínima: 70%</span>
          </div>

          {currentModule.quiz.map((q) => (
            <div key={q.id} className="space-y-2">
              <p className="text-xs font-bold text-slate-800">{q.question}</p>
              <div className="space-y-1.5 pl-2">
                {q.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className={`flex items-center gap-2.5 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                      selectedAnswers[q.id] === optIdx ? 'bg-blue-50 border-accent text-slate-800 font-semibold' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={selectedAnswers[q.id] === optIdx}
                      onChange={() => onSelectAnswer(q.id, optIdx)}
                      className="text-accent focus:ring-0"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {quizScore !== null && (
            <div
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                quizScore >= 70 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              <span>
                {quizScore >= 70 ? `Parabéns! Você obteve ${quizScore}% no teste de fixação!` : `Sua nota foi ${quizScore}%. Tente novamente para atingir 70%.`}
              </span>
              <span className="font-mono">{quizScore}%</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm transition-all">
              Finalizar Teste de Fixação
            </button>
          </div>
        </form>
      )}

      {/* PAINEL DE TELEMETRIA xAPI / SCORM */}
      <div className="bg-slate-900 text-white p-4 rounded-xl space-y-3 text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="font-bold text-slate-300 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Telemetria de Eventos SCORM / xAPI (Tin Can)
          </span>
          <button
            type="button"
            onClick={onSimulateXAPI}
            className="px-2.5 py-1 bg-accent hover:bg-accent-hover rounded text-[11px] font-bold text-white transition-colors"
          >
            + Simular Interação xAPI
          </button>
        </div>

        <div className="space-y-1.5 font-mono text-[11px] max-h-32 overflow-y-auto">
          {xapiStatements.map((stmt, idx) => (
            <div key={idx} className="flex justify-between text-slate-400 bg-slate-800/60 p-1.5 rounded">
              <span>
                [{stmt.timestamp}] <strong>{stmt.actor}</strong> {stmt.verb} <em>"{stmt.objectName}"</em>
              </span>
              <span className="text-emerald-400 font-bold">{stmt.result?.success ? '✓ 100%' : 'SENT'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
