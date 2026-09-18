import React, { useState } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Input } from '../ui/Input';
import { PageHeader } from '../ui/PageHeader';
import { useAuditLogs } from './useAuditLogs';

export const AuditTrailScreen: React.FC = () => {
  const { logs, loading, error } = useAuditLogs();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('TODOS');

  const supportCount = logs.filter((l) => l.isPlatformSupport).length;

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.actorEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.targetResource.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details ?? '').toLowerCase().includes(searchTerm.toLowerCase());

    // Eventos do dono da plataforma ficam fora da lista padrão, mas continuam gravados e visíveis no filtro próprio.
    const matchesAction =
      actionFilter === 'TODOS' ? !log.isPlatformSupport : actionFilter === 'SUPORTE' ? log.isPlatformSupport : log.actionType === actionFilter && !log.isPlatformSupport;

    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 font-sans text-ink max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Trilha de Auditoria & Segurança LGPD (Audit Trail)"
        subtitle="Logs de acessos e operações críticas registrados em tempo real (login, consulta a fichas de colaboradores, assinatura de documentos, aprovações de férias/benefícios, fechamento de folha e alterações em dados de pessoas, avaliações, carreira e configurações)"
        badge={<Badge variant="success" size="sm">Registro Contínuo</Badge>}
      />

      {supportCount > 0 && actionFilter !== 'SUPORTE' && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {supportCount} evento(s) de suporte da plataforma neste período. Selecione "Suporte da plataforma" no filtro para vê-los.
        </div>
      )}

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar a trilha: {error}</div>}

      <Card
        noPadding
        header={
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4">
            <div className="w-full sm:w-72">
              <Input
                placeholder="Buscar por e-mail, recurso ou detalhe..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink-muted">Tipo de Ação:</span>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="bg-app-surface border border-line rounded px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-accent"
              >
                <option value="TODOS">Todas as Ações</option>
                <option value="INSERT">Inclusões (INSERT)</option>
                <option value="UPDATE">Alterações (UPDATE)</option>
                <option value="DELETE">Exclusões (DELETE)</option>
                <option value="EXPORT">Exportações (EXPORT)</option>
                <option value="LOGIN">Acessos (LOGIN)</option>
                <option value="VIEW">Consultas (VIEW)</option>
                <option value="SUPORTE">Suporte da plataforma</option>
              </select>
            </div>
          </div>
        }
      >
        {loading ? (
          <p className="text-xs text-ink-muted text-center py-12">Carregando...</p>
        ) : filteredLogs.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-bold text-ink">Nenhum registro de auditoria encontrado.</p>
            <p className="text-xs text-ink-muted mt-1">
              {logs.length === 0
                ? 'Os registros aparecem aqui à medida que ações reais ocorrem no sistema (login, assinatura de documentos, aprovações, fechamento de folha).'
                : 'Ajuste a busca ou o filtro selecionado.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-app-raised text-ink-faint font-mono text-[9.5px] uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="py-2.5 px-4">Data / Hora</th>
                  <th className="py-2.5 px-3">Usuário (Ator)</th>
                  <th className="py-2.5 px-3">Tipo de Operação</th>
                  <th className="py-2.5 px-3">Recurso Afetado</th>
                  <th className="py-2.5 px-3">Dispositivo</th>
                  <th className="py-2.5 px-4">Detalhes da Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-sans">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-app-raised/50 transition-colors">
                    <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-3 px-3 font-semibold text-ink">
                      {log.actorEmail}
                    </td>
                    <td className="py-3 px-3">
                      <Badge
                        variant={
                          log.actionType === 'INSERT' ? 'success' :
                          log.actionType === 'UPDATE' ? 'warning' :
                          log.actionType === 'DELETE' ? 'danger' :
                          log.actionType === 'EXPORT' ? 'info' : 'neutral'
                        }
                        size="sm"
                      >
                        {log.actionType}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-ink-muted">
                      {log.targetResource}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-ink-faint max-w-[220px] truncate" title={log.deviceInfo ?? ''}>
                      {log.deviceInfo ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-ink max-w-xs">
                      {log.details ?? '—'}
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

export default AuditTrailScreen;
