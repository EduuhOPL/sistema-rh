import { getHrDocumentSignedUrl } from '../lib/storage/hrDocuments';
import React, { useMemo, useState } from 'react';
import { LazyMotion, AnimatePresence, m, domMax } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useApprovals } from '../hooks/useApprovals';
import { useUIStore } from '../store/useUIStore';
import { PageHeader, Badge, EmptyState, StatTile, SkeletonApprovalCard, MotionContainer, MotionItem, MotionCard, Button } from './ui';
import { CheckSquare, Check, Clock, X, AlertCircle, RefreshCw } from 'lucide-react';
import { TimeAdjustment } from '../types/rh';
import { ApprovalFilters } from './approvals/ApprovalFilters';
import { ApprovalCard } from './approvals/ApprovalCard';
import { UndoBanner } from './approvals/UndoBanner';
import { DocumentPreviewModal } from './approvals/DocumentPreviewModal';
import { useUndoQueue } from './approvals/useUndoQueue';

export const ApprovalsHubScreen: React.FC = () => {
  const { profile } = useAuth();
  const { adjustments, loading: isLoading, error, refresh, updateStatus } = useApprovals();
  const addNotification = useUIStore((s) => s.addNotification);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('PENDING');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);

  // Comprovantes novos sao caminhos privados (hr-documents); links antigos (http) abrem como estao.
  const openComprovante = async (pathOrUrl: string) => {
    try {
      setViewingDocUrl(/^https?:\/\//.test(pathOrUrl) ? pathOrUrl : await getHrDocumentSignedUrl(pathOrUrl));
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível abrir o comprovante.' });
    }
  };

  // Persistência definitiva no banco após a janela de 5 segundos de desfazer
  const commitAction = async (item: TimeAdjustment, action: 'APPROVED' | 'REJECTED') => {
    if (!profile) return;
    const isApproved = action === 'APPROVED';
    const reviewerId = isSupabaseConfigured ? profile.id : profile.fullName;
    const comment = isApproved
      ? 'Aprovado pelo Gestor via Central de Aprovações.'
      : 'Recusado pelo Gestor via Central de Aprovações.';

    const ok = await updateStatus(item.id, action, reviewerId, comment);
    addNotification({
      type: ok ? 'success' : 'info',
      message: ok
        ? `Solicitação de ${item.userName} ${isApproved ? 'aprovada' : 'recusada'} definitivamente.`
        : `Erro ao processar a solicitação de ${item.userName}.`,
    });
  };

  const { pendingUndos, trigger, undo, isPending: isPendingUndo } = useUndoQueue(commitAction);

  const handleApprove = (item: TimeAdjustment) => trigger(item, 'APPROVED');
  const handleReject = (item: TimeAdjustment) => trigger(item, 'REJECTED');

  const handleUndo = (id: string) => {
    const item = undo(id);
    if (item) {
      addNotification({
        type: 'info',
        message: `Ação na solicitação de ${item.userName} foi desfeita. Nenhum dado foi alterado.`,
      });
    }
  };

  const pendingCount = adjustments.filter((a) => a.status === 'PENDING').length;
  const approvedCount = adjustments.filter((a) => a.status === 'APPROVED').length;
  const rejectedCount = adjustments.filter((a) => a.status === 'REJECTED').length;

  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((adj) => {
      if (isPendingUndo(adj.id)) return false;

      const matchesStatus = statusFilter === 'ALL' || adj.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || adj.adjustment_type === typeFilter;
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        query === '' ||
        (adj.userName || '').toLowerCase().includes(query) ||
        adj.justificativa.toLowerCase().includes(query) ||
        (adj.userRole || '').toLowerCase().includes(query) ||
        (adj.userDepartamento || '').toLowerCase().includes(query);

      return matchesStatus && matchesType && matchesSearch;
    });
  }, [adjustments, statusFilter, typeFilter, searchQuery, pendingUndos]);

  return (
    <LazyMotion features={domMax}>
      <MotionContainer className="space-y-6 font-sans text-ink">
        <UndoBanner pendingUndos={pendingUndos} onUndo={handleUndo} />

        {error && (
          <MotionItem>
            <div className="bg-crit-soft border border-crit/20 text-crit-text p-4 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-crit shrink-0" />
                <div>
                  <p className="font-bold text-crit-text">Erro ao carregar solicitações do Supabase</p>
                  <p className="text-crit text-[11px] mt-0.5">{error}</p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => refresh()} className="border-crit/30 bg-white hover:bg-crit-soft text-crit-text shrink-0">
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Tentar novamente
              </Button>
            </div>
          </MotionItem>
        )}

        <MotionItem>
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
        </MotionItem>

        <MotionItem>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <MotionCard isInteractive>
              <StatTile
                label="Solicitações Pendentes"
                value={pendingCount.toString()}
                subtext="Requer análise do Gestor"
                icon={<Clock className="w-4 h-4" />}
                status={pendingCount > 0 ? 'warn' : 'ok'}
              />
            </MotionCard>
            <MotionCard isInteractive>
              <StatTile
                label="Aprovadas na Competência"
                value={approvedCount.toString()}
                subtext="Tratamentos concluídos"
                icon={<Check className="w-4 h-4" />}
                status="ok"
              />
            </MotionCard>
            <MotionCard isInteractive>
              <StatTile
                label="Recusadas / Indeferidas"
                value={rejectedCount.toString()}
                subtext="Com parecer registrado"
                icon={<X className="w-4 h-4" />}
                status="neutral"
              />
            </MotionCard>
          </div>
        </MotionItem>

        <MotionItem>
          <ApprovalFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
          />
        </MotionItem>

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
              {filteredAdjustments.map((item) => (
                <ApprovalCard
                  key={item.id}
                  item={item}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onViewDocument={openComprovante}
                />
              ))}
            </m.div>
          )}
        </AnimatePresence>

        <DocumentPreviewModal url={viewingDocUrl} onClose={() => setViewingDocUrl(null)} />
      </MotionContainer>
    </LazyMotion>
  );
};

export default ApprovalsHubScreen;
