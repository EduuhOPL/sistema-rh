import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PageHeader, Card, Button, Badge, EmptyState, StatTile, Modal, HoldToConfirm, SkeletonApprovalCard } from './ui';
import { LazyMotion, AnimatePresence, m, domMax } from 'motion/react';
import {
  CheckSquare,
  Search,
  Check,
  X,
  FileText,
  Clock,
  User,
  ExternalLink,
  Undo2,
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
  target_time?: string;
  adjustment_type: AdjustmentType;
  justificativa: string;
  comprovante_url?: string;
  status: AdjustmentStatus;
  created_at: string;
  reviewed_by?: string;
  reviewed_at?: string;
  review_comment?: string;
}

export interface PendingUndoAction {
  id: string;
  item: AdjustmentItem;
  action: 'APPROVED' | 'REJECTED';
  timeoutId: any;
  startTime: number;
}

const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, string> = {
  ESQUECIMENTO_PONTO: 'Esquecimento de Ponto',
  ATESTADO_MEDICO: 'Atestado Médico',
  SOLICITACAO_FOLGA: 'Solicitação de Folga',
  ERRO_SISTEMA: 'Erro de Dispositivo',
  OUTROS: 'Outros Ajustes',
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

  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  // Fila de ações com desfazer pendente (janela de 5s antes da persistência)
  const [pendingUndos, setPendingUndos] = useState<PendingUndoAction[]>([]);
  const pendingUndosRef = useRef<PendingUndoAction[]>([]);
  pendingUndosRef.current = pendingUndos;

  const fetchAdjustments = useCallback(async () => {
    setIsLoading(true);

    const mockList: AdjustmentItem[] = [
      {
        id: 'adj-01',
        user_id: 'user-01',
        userName: 'Beatriz Lima',
        userAvatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
        userCargo: 'UX/UI Designer',
        userDepartamento: 'Produto & Design',
        target_date: '2026-08-20',
        target_time: '09:15',
        adjustment_type: 'ATESTADO_MEDICO',
        justificativa: 'Consulta odontológica de urgência com atestado.',
        comprovante_url: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=800',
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
          setAdjustments(mockList);
        } else if (data && data.length > 0) {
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
        } else {
          setAdjustments(mockList);
        }
      } catch (err) {
        console.error(err);
        setAdjustments(mockList);
      }
    } else {
      setAdjustments(mockList);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchAdjustments();
  }, [fetchAdjustments]);

  // Limpeza de timers ao desmontar
  useEffect(() => {
    return () => {
      pendingUndosRef.current.forEach((u) => clearTimeout(u.timeoutId));
    };
  }, []);

  // Persistência definitiva no banco após a janela de 5 segundos
  const commitActionToDatabase = async (item: AdjustmentItem, action: 'APPROVED' | 'REJECTED') => {
    if (!profile) return;
    const nowISO = new Date().toISOString();
    const isApproved = action === 'APPROVED';
    const commentText = isApproved
      ? 'Aprovado pelo Gestor via Central de Aprovações.'
      : 'Recusado pelo Gestor via Central de Aprovações.';

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('time_adjustments')
          .update({
            status: action,
            reviewed_by: profile.id,
            reviewed_at: nowISO,
            review_comment: commentText,
          })
          .eq('id', item.id);

        if (error) throw new Error(error.message);
      } else {
        setAdjustments((prev) =>
          prev.map((adj) =>
            adj.id === item.id
              ? {
                  ...adj,
                  status: action,
                  reviewed_by: profile.fullName,
                  reviewed_at: nowISO,
                  review_comment: commentText,
                }
              : adj
          )
        );
      }

      setPendingUndos((prev) => prev.filter((p) => p.id !== item.id));
      showToast('success', `Solicitação de ${item.userName} ${isApproved ? 'aprovada' : 'recusada'} definitivamente.`);
    } catch (err: any) {
      showToast('info', `Erro ao processar: ${err.message}`);
      setPendingUndos((prev) => prev.filter((p) => p.id !== item.id));
    }
  };

  // Disparo da ação com janela de 5 segundos para Desfazer (Undo)
  const triggerActionWithUndo = (item: AdjustmentItem, action: 'APPROVED' | 'REJECTED') => {
    // Cancela qualquer timer prévio do mesmo item
    const existing = pendingUndos.find((p) => p.id === item.id);
    if (existing) {
      clearTimeout(existing.timeoutId);
    }

    const timeoutId = setTimeout(() => {
      commitActionToDatabase(item, action);
    }, 5000);

    setPendingUndos((prev) => [
      ...prev.filter((p) => p.id !== item.id),
      {
        id: item.id,
        item,
        action,
        timeoutId,
        startTime: Date.now(),
      },
    ]);
  };

  // Desfazer (Undo) ação antes da escrita no banco
  const handleUndoAction = (id: string) => {
    const target = pendingUndos.find((p) => p.id === id);
    if (target) {
      clearTimeout(target.timeoutId);
      setPendingUndos((prev) => prev.filter((p) => p.id !== id));
      showToast('info', `Ação na solicitação de ${target.item.userName} foi desfeita. Nenhum dado foi alterado.`);
    }
  };

  // Aprovação direta tradicional via botão desktop
  const handleApprove = (item: AdjustmentItem) => {
    triggerActionWithUndo(item, 'APPROVED');
  };

  // Recusa direta tradicional via botão desktop
  const handleReject = (item: AdjustmentItem) => {
    triggerActionWithUndo(item, 'REJECTED');
  };

  const showToast = (type: 'success' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const pendingCount = adjustments.filter((a) => a.status === 'PENDING').length;
  const approvedCount = adjustments.filter((a) => a.status === 'APPROVED').length;
  const rejectedCount = adjustments.filter((a) => a.status === 'REJECTED').length;

  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((adj) => {
      // Oculta itens que estão aguardando confirmação no timer de desfazer
      const isPendingUndo = pendingUndos.some((u) => u.id === adj.id);
      if (isPendingUndo) return false;

      const matchesStatus = statusFilter === 'ALL' || adj.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || adj.adjustment_type === typeFilter;
      const matchesSearch =
        searchQuery === '' ||
        adj.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        adj.justificativa.toLowerCase().includes(searchQuery.toLowerCase()) ||
        adj.userCargo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        adj.userDepartamento.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [adjustments, statusFilter, typeFilter, searchQuery, pendingUndos]);

  return (
    <LazyMotion features={domMax}>
      <div className="space-y-6 font-sans text-ink">
        {/* BANNER FLUTUANTE DE DESFAZER AÇÕES PENDENTES (5 SEGUNDOS) */}
        <AnimatePresence>
          {pendingUndos.map((undoItem) => (
            <m.div
              key={`undo-${undoItem.id}`}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="p-3.5 bg-nav-bg text-white border border-nav-line rounded-xl shadow-lg flex items-center justify-between gap-4 animate-fadeIn"
            >
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-warn animate-ping" />
                <span className="text-xs">
                  Solicitação de <strong>{undoItem.item.userName}</strong> marcada como{' '}
                  <strong className={undoItem.action === 'APPROVED' ? 'text-ok' : 'text-crit'}>
                    {undoItem.action === 'APPROVED' ? 'Aprovada' : 'Recusada'}
                  </strong>
                  . Persistindo em ~5s...
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUndoAction(undoItem.id)}
                leftIcon={<Undo2 className="w-3.5 h-3.5 text-warn" />}
                className="bg-nav-active border-nav-line text-white hover:bg-nav-active/80 text-xs"
              >
                Desfazer
              </Button>
            </m.div>
          ))}
        </AnimatePresence>

        {/* TOAST TEMPORÁRIO */}
        {toast && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn ${
              toast.type === 'success' ? 'bg-ok-soft border-ok/30 text-ok' : 'bg-accent-soft border-accent/30 text-accent'
            }`}
          >
            <span>{toast.text}</span>
            <button onClick={() => setToast(null)} className="text-ink-muted hover:text-ink font-bold ml-4">
              ✕
            </button>
          </div>
        )}

        {/* HEADER DA PÁGINA */}
        <PageHeader
          title="Central de Aprovações"
          subtitle="Aprovação e recusa de ajustes de ponto, atestados médicos e solicitações de folga da equipe"
          badge={
            pendingCount > 0 ? (
              <Badge variant="warning" size="sm">
                {pendingCount} Pendentes
              </Badge>
            ) : (
              <Badge variant="success" size="sm">
                Tudo em Dia
              </Badge>
            )
          }
        />

        {/* STAT TILES */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatTile
            label="Solicitações Pendentes"
            value={pendingCount.toString()}
            subtext="Requer análise do Gestor"
            icon={<Clock className="w-4 h-4" />}
            status={pendingCount > 0 ? 'warn' : 'ok'}
          />
          <StatTile
            label="Aprovadas na Competência"
            value={approvedCount.toString()}
            subtext="Tratamentos concluídos"
            icon={<Check className="w-4 h-4" />}
            status="ok"
          />
          <StatTile
            label="Recusadas / Indeferidas"
            value={rejectedCount.toString()}
            subtext="Com parecer registrado"
            icon={<X className="w-4 h-4" />}
            status="neutral"
          />
        </div>

        {/* BARRA DE FILTROS */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-app-surface p-3 rounded-xl border border-line shadow-sm">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-ink-faint absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por colaborador, motivo ou cargo..."
              className="w-full bg-app-surface border border-line text-xs text-ink placeholder-ink-faint rounded pl-9 pr-3 py-1.5 focus:outline-none focus:border-accent"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-app-surface border border-line text-xs text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent"
            >
              <option value="PENDING">Status: Pendentes</option>
              <option value="APPROVED">Status: Aprovados</option>
              <option value="REJECTED">Status: Recusados</option>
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

        {/* LISTA DE SOLICITAÇÕES COM DRAG MOBILE E CROSS-FADE */}
        <AnimatePresence>
          {isLoading ? (
            <m.div
              key="skeleton-approvals"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-3"
            >
              <SkeletonApprovalCard />
              <SkeletonApprovalCard />
              <SkeletonApprovalCard />
            </m.div>
          ) : filteredAdjustments.length === 0 ? (
            <m.div
              key="empty-approvals"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <EmptyState
                icon={<CheckSquare className="w-6 h-6 text-ink-muted" />}
                title="Nenhuma solicitação encontrada"
                description="Não há pendências com os filtros selecionados no momento."
              />
            </m.div>
          ) : (
            <m.div
              key="real-approvals"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              {filteredAdjustments.map((item) => {
                const statusBadge = STATUS_BADGE_VARIANTS[item.status];
                const typeLabel = ADJUSTMENT_TYPE_LABELS[item.adjustment_type] || 'Outros';
                const isPending = item.status === 'PENDING';

                return (
                  <div key={item.id} className="relative overflow-hidden rounded-2xl">
                    {/* CAMADA DE FUNDO REVELADA DURANTE O ARRASTO MOBILE (> 96px à direita / < -96px à esquerda) */}
                    {isPending && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 rounded-2xl flex items-center justify-between select-none pointer-events-none"
                      >
                        {/* Ação da Esquerda (Deslizar para a DIREITA -> APROVAR) */}
                        <div className="h-full w-1/2 bg-ok-soft text-ok font-bold text-xs flex items-center justify-start pl-6 gap-2 rounded-l-2xl border-l-4 border-ok">
                          <Check className="w-5 h-5" />
                          <span>Deslize para Aprovar</span>
                        </div>

                        {/* Ação da Direita (Deslizar para a ESQUERDA -> RECUSAR) */}
                        <div className="h-full w-1/2 bg-crit-soft text-crit font-bold text-xs flex items-center justify-end pr-6 gap-2 rounded-r-2xl border-r-4 border-crit">
                          <span>Deslize para Recusar</span>
                          <X className="w-5 h-5" />
                        </div>
                      </div>
                    )}

                    {/* CARTÃO INTERATIVO COM DRAG="X" NO MOBILE */}
                    <m.div
                      drag={isPending ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.65}
                      onDragEnd={(_, info) => {
                        if (!isPending) return;
                        if (info.offset.x > 96) {
                          triggerActionWithUndo(item, 'APPROVED');
                        } else if (info.offset.x < -96) {
                          triggerActionWithUndo(item, 'REJECTED');
                        }
                      }}
                      className="relative z-10 bg-app-surface border border-line rounded-2xl p-4 shadow-sm"
                    >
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

                        {/* Ações Rápidas (Desktop, Teclado & Leitor de Tela) */}
                        <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 w-full lg:w-auto justify-end flex-shrink-0">
                          {isPending ? (
                            <>
                              <HoldToConfirm
                                variant="danger"
                                size="sm"
                                label="Recusar"
                                confirmingLabel="Recusando..."
                                doneLabel="Recusado"
                                disabled={isActionLoading}
                                onConfirm={() => handleReject(item)}
                              />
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
                    </m.div>
                  </div>
                );
              })}
            </m.div>
          )}
        </AnimatePresence>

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
    </LazyMotion>
  );
};

export default ApprovalsHubScreen;
