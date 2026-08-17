import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

export interface NineBoxEmployee {
  id: string;
  name: string;
  role: string;
  boxId: number; // 1 a 9
  avatarUrl?: string;
}

const BOX_LABELS: Record<number, { title: string; desc: string; bg: string; text: string }> = {
  1: { title: 'Enigma / Risco', desc: 'Alto Potencial, Baixo Desempenho', bg: 'bg-amber-50/70 border-amber-200', text: 'text-amber-800' },
  2: { title: 'Forte Desempenho', desc: 'Alto Potencial, Médio Desempenho', bg: 'bg-blue-50/70 border-blue-200', text: 'text-blue-800' },
  3: { title: 'Estrela / Top Talent', desc: 'Alto Potencial, Alto Desempenho', bg: 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400/20', text: 'text-emerald-900' },
  4: { title: 'Dilema', desc: 'Médio Potencial, Baixo Desempenho', bg: 'bg-rose-50/50 border-rose-200', text: 'text-rose-800' },
  5: { title: 'Mantenedor Chave', desc: 'Médio Potencial, Médio Desempenho', bg: 'bg-slate-50 border-slate-200', text: 'text-slate-800' },
  6: { title: 'Forte Profissional', desc: 'Médio Potencial, Alto Desempenho', bg: 'bg-blue-50/70 border-blue-200', text: 'text-blue-800' },
  7: { title: 'Insuficiente', desc: 'Baixo Potencial, Baixo Desempenho', bg: 'bg-rose-100/60 border-rose-300', text: 'text-rose-900' },
  8: { title: 'Eficaz', desc: 'Baixo Potencial, Médio Desempenho', bg: 'bg-slate-50 border-slate-200', text: 'text-slate-800' },
  9: { title: 'Especialista / Comprometido', desc: 'Baixo Potencial, Alto Desempenho', bg: 'bg-indigo-50/70 border-indigo-200', text: 'text-indigo-800' },
};

export const InteractiveNineBoxGrid: React.FC = () => {
  const [employees, setEmployees] = useState<NineBoxEmployee[]>([
    { id: 'emp-1', name: 'Eduardo Souza', role: 'Engenheiro Sênior', boxId: 3, avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150' },
    { id: 'emp-2', name: 'Carlos Silva', role: 'Gerente de TI', boxId: 2, avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150' },
    { id: 'emp-3', name: 'Mariana Oliveira', role: 'Diretora de RH', boxId: 3, avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150' },
    { id: 'emp-4', name: 'Fernanda Lima', role: 'Analista de RH', boxId: 5, avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150' },
    { id: 'emp-5', name: 'Lucas Mendes', role: 'Desenvolvedor Pleno', boxId: 1, avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150' },
  ]);

  const [draggedEmpId, setDraggedEmpId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedEmpId(id);
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetBoxId: number) => {
    e.preventDefault();
    if (!draggedEmpId) return;

    setEmployees((prev) =>
      prev.map((emp) => (emp.id === draggedEmpId ? { ...emp, boxId: targetBoxId } : emp))
    );
    setDraggedEmpId(null);
  };

  return (
    <Card
      header={
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              Matriz 9-Box Interativa (Potencial x Desempenho)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Arraste e solte os colaboradores entre os quadrantes para atualizar o mapeamento de talentos
            </p>
          </div>
          <Badge variant="info" size="md">Drag & Drop Ativo</Badge>
        </div>
      }
    >
      <div className="grid grid-cols-3 gap-3 min-h-[420px]">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((boxId) => {
          const config = BOX_LABELS[boxId];
          const boxEmps = employees.filter((e) => e.boxId === boxId);

          return (
            <div
              key={boxId}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, boxId)}
              className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${config.bg}`}
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5 mb-2">
                  <span className={`text-xs font-extrabold ${config.text}`}>{config.title}</span>
                  <span className="text-[10px] font-bold text-slate-400 bg-white/80 px-1.5 py-0.5 rounded border border-slate-200">
                    #{boxId}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 mb-2 leading-tight">{config.desc}</p>
              </div>

              {/* Lista de Colaboradores Drag & Drop */}
              <div className="space-y-1.5 min-h-[60px]">
                {boxEmps.map((emp) => (
                  <div
                    key={emp.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, emp.id)}
                    className="p-2 bg-white rounded-lg shadow-sm border border-slate-200 hover:shadow-md cursor-grab active:cursor-grabbing flex items-center gap-2 transition-all hover:scale-[1.02]"
                  >
                    <img
                      src={emp.avatarUrl}
                      alt={emp.name}
                      className="w-6 h-6 rounded-full object-cover border border-slate-300"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-slate-800 truncate">{emp.name}</div>
                      <div className="text-[9px] text-slate-500 truncate">{emp.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
