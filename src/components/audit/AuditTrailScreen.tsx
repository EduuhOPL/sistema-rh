import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { ShieldCheck } from 'lucide-react';

export interface AuditLogItem {
  id: string;
  timestamp: string;
  actorEmail: string;
  actionType: 'INSERT' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'LOGIN';
  targetResource: string;
  ipAddress: string;
  deviceInfo: string;
  details: string;
}

export const AuditTrailScreen: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('TODOS');

  const logs: AuditLogItem[] = [
    {
      id: 'log-101',
      timestamp: new Date(Date.now() - 600000).toISOString(),
      actorEmail: 'admin@rh.com',
      actionType: 'EXPORT',
      targetResource: 'Espelho de Ponto (Portaria 671)',
      ipAddress: '192.168.11.143',
      deviceInfo: 'Chrome / Windows 11',
      details: 'Exportação de Arquivo Eletrônico de Jornada (AEJ) com hash SHA-256.',
    },
    {
      id: 'log-102',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      actorEmail: 'gestor@rh.com',
      actionType: 'UPDATE',
      targetResource: 'Ajuste de Ponto #adj-404',
      ipAddress: '192.168.11.105',
      deviceInfo: 'Safari / macOS',
      details: 'Aprovação de atestado médico para Eduardo Souza.',
    },
    {
      id: 'log-103',
      timestamp: new Date(Date.now() - 7200000).toISOString(),
      actorEmail: 'colaborador@rh.com',
      actionType: 'INSERT',
      targetResource: 'TimeLog (Portaria 671)',
      ipAddress: '192.168.11.143',
      deviceInfo: 'Edge / Windows 11',
      details: 'Marcação de Entrada realizada com validação de geolocalização.',
    },
    {
      id: 'log-104',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      actorEmail: 'admin@rh.com',
      actionType: 'LOGIN',
      targetResource: 'Autenticação Supabase Auth',
      ipAddress: '177.12.44.89',
      deviceInfo: 'Chrome / Windows 11',
      details: 'Login bem-sucedido via e-mail e senha.',
    },
  ];

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.actorEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.targetResource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = actionFilter === 'TODOS' || log.actionType === actionFilter;

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 font-sans text-slate-800">
      <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <span>Trilha de Auditoria & Segurança LGPD (Audit Trail)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Logs imutáveis de acessos, alterações, exportações e operações críticas do sistema
          </p>
        </div>
        <Badge variant="success" size="md">Conformidade LGPD Ativa</Badge>
      </header>

      <Card
        header={
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="w-full sm:w-72">
              <Input
                placeholder="Buscar por e-mail, IP ou recurso..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <span>Filtrar por Ação:</span>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none"
              >
                <option value="TODOS">Todas as Ações</option>
                <option value="INSERT">Inclusões (INSERT)</option>
                <option value="UPDATE">Alterações (UPDATE)</option>
                <option value="DELETE">Exclusões (DELETE)</option>
                <option value="EXPORT">Exportações (EXPORT)</option>
                <option value="LOGIN">Autenticações (LOGIN)</option>
              </select>
            </div>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <th className="p-3">Horário</th>
                <th className="p-3">Usuário / Ator</th>
                <th className="p-3">Operação</th>
                <th className="p-3">Recurso Afetado</th>
                <th className="p-3">Endereço IP</th>
                <th className="p-3">Dispositivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    Nenhum log encontrado para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-mono text-slate-600">
                      {new Date(log.timestamp).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-3 font-semibold text-slate-800">{log.actorEmail}</td>
                    <td className="p-3">
                      <Badge
                        variant={
                          log.actionType === 'DELETE'
                            ? 'danger'
                            : log.actionType === 'EXPORT'
                            ? 'info'
                            : log.actionType === 'UPDATE'
                            ? 'warning'
                            : 'success'
                        }
                        size="sm"
                      >
                        {log.actionType}
                      </Badge>
                    </td>
                    <td className="p-3 font-medium text-slate-700">{log.targetResource}</td>
                    <td className="p-3 font-mono text-slate-500">{log.ipAddress}</td>
                    <td className="p-3 text-slate-500 truncate max-w-xs">{log.deviceInfo}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AuditTrailScreen;
