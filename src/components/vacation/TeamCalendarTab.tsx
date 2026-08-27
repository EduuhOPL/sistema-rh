import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Calendar } from 'lucide-react';

// OBS: esta linha do tempo é uma ilustração estática do conceito de Gantt de
// férias (3 colaboradores fixos), não deriva de `teamRequests` — mantido
// assim nesta divisão do componente; tornar isso data-driven é um passo
// futuro separado, não incluído nesta refatoração estrutural.
export const TeamCalendarTab: React.FC = () => (
  <div className="space-y-6">
    <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Calendar className="w-4 h-4 text-accent" />
            <span>Linha do Tempo Visual de Férias da Equipe (Agosto 2026)</span>
          </h2>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Monitore ausências simultâneas para evitar desfalques operacionais nos departamentos.
          </p>
        </div>
        <Badge variant="info" size="sm" className="font-mono self-start sm:self-auto">
          Agosto / 2026
        </Badge>
      </div>

      <div className="space-y-4 pt-2">
        <div className="grid grid-cols-12 gap-1 text-[10px] font-mono font-semibold text-slate-400 border-b border-slate-100 pb-2 text-center">
          <span>01-03</span>
          <span>04-06</span>
          <span>07-09</span>
          <span>10-12</span>
          <span>13-15</span>
          <span>16-18</span>
          <span>19-21</span>
          <span>22-24</span>
          <span>25-27</span>
          <span>28-30</span>
          <span>31</span>
          <span>Status</span>
        </div>

        <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250"
                alt="Beatriz Lima"
                className="w-6 h-6 rounded-full object-cover border border-slate-300"
              />
              <span className="font-semibold text-slate-800">Beatriz Lima</span>
              <span className="text-[10px] text-slate-400">&bull; Produto & Design</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              01 a 15 de Agosto (15 dias)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
            <div className="absolute left-0 w-1/2 h-full bg-ok rounded-full" title="01 a 15 de Agosto" />
          </div>
        </div>

        <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250"
                alt="Mariana Oliveira"
                className="w-6 h-6 rounded-full object-cover border border-slate-300"
              />
              <span className="font-semibold text-slate-800">Mariana Oliveira</span>
              <span className="text-[10px] text-slate-400">&bull; Recursos Humanos</span>
            </div>
            <span className="text-[11px] font-mono text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
              18 a 28 de Agosto (10 dias)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
            <div className="absolute left-[55%] w-[35%] h-full bg-accent rounded-full" title="18 a 28 de Agosto" />
          </div>
        </div>

        <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img
                src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250"
                alt="Lucas Mendes"
                className="w-6 h-6 rounded-full object-cover border border-slate-300"
              />
              <span className="font-semibold text-slate-800">Lucas Mendes</span>
              <span className="text-[10px] text-slate-400">&bull; Financeiro</span>
            </div>
            <span className="text-[11px] font-mono text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
              Solicitação Pendente (10 a 30 de Setembro)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
            <span className="text-[9px] font-mono text-slate-400 pl-2">Sem férias em Agosto</span>
          </div>
        </div>
      </div>
    </Card>
  </div>
);
