import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PageHeader, Card, Button, Badge, EmptyState, StatTile, Modal } from './ui';
import {
  CheckSquare,
  Search,
  Check,
  X,
  FileText,
  Clock,
  User,
  ExternalLink,
} from 'lucide-react';

export type AdjustmentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type AdjustmentType =
  | 'ESQUECIMENTO_PONTO'
  | 'ATESTADO_MEDICO'
  | 'SOLICITACAO_FOLGA'
  | 'ERRO_SISTEMA'
  | 'OUTROS';

export interface AdjustmentItem {
  id: string;
  user_id: string;
  userName: string;
  userAvatar: string;
  userCargo: string;
  userDepartamento: string;
  target_date: string;
  target_time?: string | null;
  adjustment_type: AdjustmentType;
  justificativa: string;
  comprovante_url?: string | null;
  status: AdjustmentStatus;
  created_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_comment?: string | null;
}

const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, string> = {
  ESQUECIMENTO_PONTO: 'Esquecimento de Ponto',
  ATESTADO_MEDICO: 'Atestado Médico',
  SOLICITACAO_FOLGA: 'Solicitação de Folga',
  ERRO_SISTEMA: 'Erro no Sistema / App',
  OUTROS: 'Outros Motivos',
};

const STATUS_BADGE_VARIANTS: Record<AdjustmentStatus, { label: string; variant: 'warning' | 'success' | 'danger' }> = {
  PENDING: { label: 'Pendente', variant: 'warning' },
  APPROVED: { label: 'Aprovado', variant: 'success' },
  REJECTED: { label: 'Recusado', variant: 'danger' },
};

export const ApprovalsHubScreen: React.FC = () => {
  const { profile } = useAuth();

  const [adjustments, setAdjustments] = useState<AdjustmentItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const [rejectingItem, setRejectingItem] = useState<AdjustmentItem | null>(null);
  const [rejectComment, setRejectComment] = useState<string>('');
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  const fetchAdjustments = useCallback(async () => {
    setIsLoading(true);

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('time_adjustments')
          .select(`
            *,
            profiles:user_id (
              full_name,
              cargo,
              departamento
            )
          `)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Erro ao buscar time_adjustments:', error);
        } else if (data) {
          const mapped: AdjustmentItem[] = data.map((item: any) => ({
            id: item.id,
            user_id: item.user_id,
            userName: item.profiles?.full_name || 'Colaborador',
            userAvatar: `https://images.unsplash.com/photo-${1500000000000 + (item.user_id.charCodeAt(0) * 1000)}?auto=format&fit=crop&q=80&w=150`,
            userCargo: item.profiles?.cargo || 'Colaborador',
            userDepartamento: item.profiles?.departamento || 'Geral',
            target_date: item.target_date,
            target_time: item.target_time,
            adjustment_type: item.adjustment_type,
            justificativa: item.justificativa,
            comprovante_url: item.comprovante_url,
            status: item.status,
            created_at: item.created_at,
            reviewed_by: item.reviewed_by,
            reviewed_at: item.reviewed_at,
            review_comment: item.review_comment,
          }));
          setAdjustments(mapped);
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      const mockList: AdjustmentItem[] = [
        {
          id: 'adj-01',
          user_id: 'user-01',
          userName: 'Beatriz Lima',
          userAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
          userCargo: 'UX Designer',
          userDepartamento: 'Design & Produto',
          target_date: '2026-08-20',
          target_time: '09:00',
          adjustment_type: 'ATESTADO_MEDICO',
          justificativa: 'Consulta odontológica de urgência. Atestado médico anexado.',
          comprovante_url: 'https://example.com/atestado.pdf',
          status: 'PENDING',
          created_at: new Date().toISOString(),
        },
        {
          id: 'adj-02',
          user_id: 'user-02',
          userName: 'Lucas Mendes',
          userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
          userCargo: 'Analista Financeiro',
          userDepartamento: 'Controladoria',
          target_date: '2026-08-19',
          target_time: '18:15',
          adjustment_type: 'ESQUECIMENTO_PONTO',
          justificativa: 'Esquecimento de registro no retorno do intervalo.',
          status: 'PENDING',
          created_at: new Date().toISOString(),
        },
        {
          id: 'adj-03',
          user_id: 'user-03',
          userName: 'Camila Rocha',
          userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
          userCargo: 'Engenheira de Software',
          userDepartamento: 'Tecnologia',
          target_date: '2026-08-18',
          target_time: '12:00',
          adjustment_type: 'SOLICITACAO_FOLGA',
          justificativa: 'Compensação de horas trabalhadas no sábado.',
          status: 'APPROVED',
          created_at: new Date().toISOString(),
          reviewed_by: 'Gestor de TI',
          reviewed_at: '2026-08-18T14:00:00Z',
          review_comment: 'Aprovado conforme combinado.',
        },
      ];
      setAdjustments(mockList);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchAdjustments();
  }, [fetchAdjustments]);

  const handleApprove = async (item: AdjustmentItem) => {
    if (!profile) return;
    setIsActionLoading(true);
    const nowISO = new Date().toISOString();

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('time_adjustments')
          .update({
            status: 'APPROVED',
            reviewed_by: profile.id,
            reviewed_at: nowISO,
            review_comment: 'Aprovado pelo Gestor via Central de Aprovações.',
          })
          .eq('id', item.id);

        if (error) throw new Error(error.message);
      } else {
        setAdjustments((prev) =>
          prev.map((adj) =>
            adj.id === item.id
              ? {
                  ...adj,
                  status: 'APPROVED',
                  reviewed_by: profile.fullName,
                  reviewed_at: nowISO,
                  review_comment: 'Aprovado pelo Gestor.',
                }
              : adj
          )
        );
      }

      showToast('success', `Solicitação de ${item.userName} aprovada com sucesso!`);
      await fetchAdjustments();
    } catch (err: any) {
      showToast('info', `Erro ao aprovar: ${err.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!profile || !rejectingItem) return;
    setIsActionLoading(true);
    const nowISO = new Date().toISOString();
    const commentText = rejectComment.trim() || 'Recusado pelo Gestor.';

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('time_adjustments')
          .update({
            status: 'REJECTED',
            reviewed_by: profile.id,
            reviewed_at: nowISO,
            review_comment: commentText,
          })
          .eq('id', rejectingItem.id);

        if (error) throw new Error(error.message);
      } else {
        setAdjustments((prev) =>
          prev.map((adj) =>
            adj.id === rejectingItem.id
              ? {
                  ...adj,
                  status: 'REJECTED',
                  reviewed_by: profile.fullName,
                  reviewed_at: nowISO,
                  review_comment: commentText,
                }
              : adj
          )
        );
      }

      showToast('info', `Solicitação de ${rejectingItem.userName} foi recusada.`);
      setRejectingItem(null);
      setRejectComment('');
      await fetchAdjustments();
    } catch (err: any) {
      showToast('info', `Erro ao recusar: ${err.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const showToast = (type: 'success' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((item) => {
      const matchesSearch =
        item.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.userDepartamento.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.userCargo.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || item.adjustment_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [adjustments, searchQuery, statusFilter, typeFilter]);

  const metrics = useMemo(() => {
    const pending = adjustments.filter((a) => a.status === 'PENDING').length;
    const approved = adjustments.filter((a) => a.status === 'APPROVED').length;
    const rejected = adjustments.filter((a) => a.status === 'REJECTED').length;
    return { pending, approved, rejected, total: adjustments.length };
  }, [adjustments]);

  return (
    <div className="space-y-6 font-sans text-ink max-w-7xl mx-auto pb-12">
      {/* HEADER DA TELA */}
      <PageHeader
        title="Central de Aprovações de Ponto"
        subtitle="Gestão de pendências, atestados médicos e ajustes de jornada com auditoria em tempo real"
        badge={<Badge variant="warning" size="sm">{metrics.pending} Pendentes</Badge>}
      />

      {/* CARDS DE RESUMO DE MÉTRICAS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile
          label="Pendentes de Análise"
          value={metrics.pending}
          subtext="Requerem ação do gestor"
          status="warn"
          onClick={() => setStatusFilter('PENDING')}
        />
        <StatTile
          label="Aprovadas no Mês"
          value={metrics.approved}
          subtext="Refletidas no espelho de ponto"
          status="ok"
          onClick={() => setStatusFilter('APPROVED')}
        />
        <StatTile
          label="Recusadas / Indeferidas"
          value={metrics.rejected}
          subtext="Com parecer registrado"
          status="crit"
          onClick={() => setStatusFilter('REJECTED')}
        />
      </div>

      {/* TOAST DE FEEDBACK */}
      {toast && (
        <div
          className={`p-3 rounded border text-xs font-semibold shadow-sm flex items-center justify-between ${
            toast.type === 'success'
              ? 'bg-ok-soft border-ok/20 text-ok'
              : 'bg-accent-soft border-accent/20 text-accent'
          }`}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} className="p-1 hover:opacity-80">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BARRA DE FILTROS */}
      <div className="bg-app-surface border border-line p-3.5 rounded-xl shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-ink-faint pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por colaborador..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-app-surface border border-line rounded pl-9 pr-3 py-1.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-app-surface border border-line text-xs text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent"
          >
            <option value="PENDING">Status: Pendentes</option>
            <option value="APPROVED">Status: Aprovadas</option>
            <option value="REJECTED">Status: Recusadas</option>
            <option value="ALL">Status: Todos</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-app-surface border border-line text-xs text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent"
          >
            <option value="ALL">Todos os Motivos</option>
            <option value="ATESTADO_MEDICO">Atestado Médico</option>
            <option value="ESQUECIMENTO_PONTO">Esquecimento de Ponto</option>
            <option value="SOLICITACAO_FOLGA">Solicitação de Folga</option>
            <option value="ERRO_SISTEMA">Erro no App</option>
          </select>
        </div>
      </div>

      {/* LISTA DE SOLICITAÇÕES */}
      {isLoading ? (
        <div className="bg-app-surface border border-line rounded-xl py-12 text-center text-ink-muted text-xs">
          Carregando solicitações do banco de dados...
        </div>
      ) : filteredAdjustments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6 text-ink-muted" />}
          title="Nenhuma solicitação encontrada"
          description="Não há pendências com os filtros selecionados no momento."
        />
      ) : (
        <div className="space-y-3">
          {filteredAdjustments.map((item) => {
            const statusBadge = STATUS_BADGE_VARIANTS[item.status];
            const typeLabel = ADJUSTMENT_TYPE_LABELS[item.adjustment_type] || 'Outros';

            return (
              <Card key={item.id} className="p-4">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  {/* Informações do Colaborador */}
                  <div className="flex items-start gap-3 min-w-[220px]">
                    <img
                      src={item.userAvatar}
                      alt={item.userName}
                      className="w-10 h-10 rounded-full object-cover border border-line flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold text-ink truncate">{item.userName}</h3>
                      <p className="text-[11px] text-ink-muted truncate">{item.userCargo}</p>
                      <span className="inline-block mt-0.5 text-[10px] font-semibold text-ink-faint bg-app-raised px-1.5 py-0.5 rounded border border-line">
                        {item.userDepartamento}
                      </span>
                    </div>
                  </div>

                  {/* Detalhes do Ajuste e Justificativa */}
                  <div className="flex-1 space-y-2 border-t lg:border-t-0 lg:border-l border-line pt-3 lg:pt-0 lg:pl-4 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="neutral" size="sm">
                        {typeLabel}
                      </Badge>
                      <span className="text-xs font-mono font-bold text-ink bg-app-raised px-2 py-0.5 rounded border border-line tabular-nums">
                        {item.target_date} {item.target_time ? `às ${item.target_time}` : ''}
                      </span>
                      <div className="ml-auto">
                        <Badge variant={statusBadge.variant} size="sm">
                          {statusBadge.label}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs text-ink bg-app-raised p-2.5 rounded border border-line">
                      "{item.justificativa}"
                    </p>

                    {item.comprovante_url && (
                      <button
                        onClick={() => setViewingDocUrl(item.comprovante_url!)}
                        className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Ver Atestado / Comprovante Anexo</span>
                      </button>
                    )}

                    {item.review_comment && (
                      <p className="text-[11px] text-ink-muted italic font-sans">
                        Parecer do Gestor: "{item.review_comment}"
                      </p>
                    )}
                  </div>

                  {/* Ações Rápidas */}
                  <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 w-full lg:w-auto justify-end flex-shrink-0">
                    {item.status === 'PENDING' ? (
                      <>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setRejectingItem(item)}
                          disabled={isActionLoading}
                        >
                          Recusar
                        </Button>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleApprove(item)}
                          disabled={isActionLoading}
                        >
                          Aprovar
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs text-ink-faint font-mono italic">
                        Processado por {item.reviewed_by || 'Gestor'}
                      </span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* MODAL DE RECUSA */}
      <Modal
        isOpen={!!rejectingItem}
        onClose={() => setRejectingItem(null)}
        title="Recusar Solicitação de Ponto"
        description={rejectingItem ? `Recusando solicitação de ${rejectingItem.userName} (${rejectingItem.target_date})` : undefined}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setRejectingItem(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleConfirmReject}
              disabled={isActionLoading}
            >
              {isActionLoading ? 'Gravando...' : 'Confirmar Recusa'}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-ink">Parecer / Motivo da Recusa *</label>
          <textarea
            rows={3}
            value={rejectComment}
            onChange={(e) => setRejectComment(e.target.value)}
            placeholder="Informe a justificativa da recusa para ciência do colaborador..."
            className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
          />
        </div>
      </Modal>

      {/* MODAL DE VISUALIZAÇÃO DE DOCUMENTO */}
      <Modal
        isOpen={!!viewingDocUrl}
        onClose={() => setViewingDocUrl(null)}
        title="Comprovante / Atestado Anexo"
        description="Visualização do documento enviado pelo colaborador"
        footer={
          <Button variant="outline" size="sm" onClick={() => setViewingDocUrl(null)}>
            Fechar
          </Button>
        }
      >
        <div className="text-center py-6 space-y-4">
          <p className="text-xs text-ink-muted">Clique abaixo para abrir o documento original em uma nova aba.</p>
          <a
            href={viewingDocUrl || '#'}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-accent text-accent-on font-semibold text-xs shadow-sm hover:bg-accent-hover"
          >
            <span>Abrir Documento Original</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </Modal>
    </div>
  );
};

export default ApprovalsHubScreen;
