import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Clock, Download } from 'lucide-react';
import { VacationRequest } from './types';

function formatDateBR(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

interface MyVacationsTabProps {
  myRequests: VacationRequest[];
  onDownloadReceipt: (employeeName: string, period: string) => void;
  monthsCompleted: number;
  cycleStart: string | null;
  cycleEnd: string | null;
  diasAdquiridos: number;
}

export const MyVacationsTab: React.FC<MyVacationsTabProps> = ({ myRequests, onDownloadReceipt, monthsCompleted, cycleStart, cycleEnd, diasAdquiridos }) => {
  const progressPercent = Math.min(100, Math.round((monthsCompleted / 12) * 100));

  return (
    <div className="space-y-6">
      {/* CARD DE PROGRESSO DO PERÍODO AQUISITIVO */}
      <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-ink">Progresso do Período Aquisitivo Vigente</h2>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              Acúmulo de dias de férias conforme os meses trabalhados no contrato.
            </p>
          </div>
          {cycleStart && cycleEnd && (
            <Badge variant="info" size="sm" className="font-mono self-start sm:self-auto">
              Período: {formatDateBR(cycleStart)} a {formatDateBR(cycleEnd)}
            </Badge>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold text-slate-700">
            <span>{monthsCompleted} Meses Concluídos ({progressPercent}%)</span>
            <span className="font-mono text-accent">{diasAdquiridos} Dias Adquiridos de 30</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-accent rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      </Card>

      {/* TABELA DE HISTÓRICO DE SOLICITAÇÕES */}
      <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Clock className="w-4 h-4 text-accent" />
            <span>Histórico das Minhas Solicitações</span>
          </h2>
        </div>

        {myRequests.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">Nenhuma solicitação de férias registrada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-medium bg-slate-50/50">
                  <th className="py-2.5 px-3">Período Solicitado</th>
                  <th className="py-2.5 px-3">Duração</th>
                  <th className="py-2.5 px-3">Abono Pecuniário (10 dias)</th>
                  <th className="py-2.5 px-3">1ª Parcela 13º</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
                {myRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-3 font-mono font-medium text-slate-800">
                      {req.startDate} a {req.endDate}
                    </td>
                    <td className="py-3 px-3 font-mono">{req.daysCount} dias</td>
                    <td className="py-3 px-3">
                      {req.abonoPecuniario ? <Badge variant="success" size="sm">Sim (Vendido)</Badge> : <span className="text-slate-400">Não</span>}
                    </td>
                    <td className="py-3 px-3">
                      {req.advanceThirteenth ? <Badge variant="info" size="sm">Sim (Adiantado)</Badge> : <span className="text-slate-400">Não</span>}
                    </td>
                    <td className="py-3 px-3">
                      {req.status === 'APROVADO' && <Badge variant="success" size="sm">Aprovado</Badge>}
                      {req.status === 'PENDENTE' && <Badge variant="warning" size="sm">Pendente</Badge>}
                      {req.status === 'EM_GOZO' && <Badge variant="info" size="sm">Em Gozo</Badge>}
                      {req.status === 'CONCLUIDO' && <Badge variant="neutral" size="sm">Concluído</Badge>}
                      {req.status === 'RECUSADO' && <Badge variant="danger" size="sm">Recusado</Badge>}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => onDownloadReceipt(req.employeeName, `${req.startDate} a ${req.endDate}`)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5 text-slate-500" />
                        <span>PDF Recibo</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
