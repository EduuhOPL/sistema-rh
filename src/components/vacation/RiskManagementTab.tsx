import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { FileText, ShieldAlert, UserCheck } from 'lucide-react';
import { EmployeeVacationRisk, VacationRequest } from './types';

interface RiskManagementTabProps {
  filteredRisks: EmployeeVacationRisk[];
  riskFilter: string;
  onRiskFilterChange: (value: string) => void;
  deptFilter: string;
  onDeptFilterChange: (value: string) => void;
  departments: string[];
  onGenerateNotice: (employeeName: string, period: string) => void;
  pendingTeamRequests: VacationRequest[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export const RiskManagementTab: React.FC<RiskManagementTabProps> = ({
  filteredRisks,
  riskFilter,
  onRiskFilterChange,
  deptFilter,
  onDeptFilterChange,
  departments,
  onGenerateNotice,
  pendingTeamRequests,
  onApprove,
  onReject,
}) => (
  <div className="space-y-6">
    {/* PAINEL DE FILTROS E APROVAÇÃO DE RISCOS */}
    <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-500" />
            <span>Controle de Riscos de Vencimento CLT e Aprovações</span>
          </h2>
          <p className="text-xs text-slate-500 font-normal mt-0.5">
            Evite o pagamento de férias em dobro monitorando prazos concessivos expirando.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={riskFilter}
            onChange={(e) => onRiskFilterChange(e.target.value)}
            className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          >
            <option value="TODOS">Todos os Riscos</option>
            <option value="NORMAL">Status Normal</option>
            <option value="ALERTA">Alerta de Vencimento</option>
            <option value="VENCIDO_DOBRO">Vencido / Pagamento em Dobro</option>
          </select>

          <select
            value={deptFilter}
            onChange={(e) => onDeptFilterChange(e.target.value)}
            className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          >
            <option value="TODOS">Todos os Setores</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>
        </div>
      </div>

      {filteredRisks.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6">Nenhum colaborador com risco de vencimento no momento.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-medium bg-slate-50/50">
                <th className="py-2.5 px-3">Colaborador</th>
                <th className="py-2.5 px-3">Início Período Aquisitivo</th>
                <th className="py-2.5 px-3">Fim Período Concessivo</th>
                <th className="py-2.5 px-3">Saldo (Dias)</th>
                <th className="py-2.5 px-3">Status de Risco</th>
                <th className="py-2.5 px-3 text-right">Ação Oficial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
              {filteredRisks.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-xs flex-shrink-0">
                        {item.employeeName.charAt(0)}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800 block">{item.employeeName}</span>
                        <span className="text-[10px] text-slate-400 block">{item.department}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono">{item.periodoAquisitivoInicio}</td>
                  <td className="py-3 px-3 font-mono text-slate-800 font-medium">{item.periodoConcessivoFim}</td>
                  <td className="py-3 px-3 font-mono font-bold text-accent">{item.diasSaldo} dias</td>
                  <td className="py-3 px-3">
                    {item.riskStatus === 'VENCIDO_DOBRO' && (
                      <Badge variant="danger" size="sm" className="font-medium">Vencido (Pago em Dobro)</Badge>
                    )}
                    {item.riskStatus === 'ALERTA' && (
                      <Badge variant="warning" size="sm" className="font-medium">Alerta (&lt;60 Dias)</Badge>
                    )}
                    {item.riskStatus === 'NORMAL' && (
                      <Badge variant="success" size="sm" className="font-medium">Prazo Regular</Badge>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => onGenerateNotice(item.employeeName, `Aviso Prévia Concessivo (${item.periodoConcessivoFim})`)}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Gerar Aviso de Férias PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>

    {/* FILA DE APROVAÇÃO DE SOLICITAÇÕES PENDENTES DA EQUIPE */}
    <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-emerald-600" />
          <span>Central de Aprovação de Solicitações da Equipe</span>
        </h2>
      </div>

      <div className="space-y-3">
        {pendingTeamRequests.length === 0 ? (
          <p className="text-xs text-slate-500 font-normal py-4 text-center">
            Nenhuma solicitação de férias pendente para aprovação no momento.
          </p>
        ) : (
          pendingTeamRequests.map((req) => (
            <div key={req.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-sm flex-shrink-0">
                  {req.employeeName.charAt(0)}
                </div>
                <div>
                  <span className="font-semibold text-slate-800 text-sm block">{req.employeeName}</span>
                  <span className="text-[11px] text-slate-500 block">{req.department}</span>
                  <span className="text-[11px] font-mono text-accent font-medium block mt-0.5">
                    Período: {req.startDate} a {req.endDate} ({req.daysCount} dias)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <Button variant="outline" size="sm" onClick={() => onReject(req.id)} className="text-rose-600 hover:bg-rose-50">
                  Recusar
                </Button>
                <Button variant="success" size="sm" onClick={() => onApprove(req.id)}>
                  Aprovar Férias
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  </div>
);
