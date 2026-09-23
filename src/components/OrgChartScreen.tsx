import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { OrgProfile, OrgNodeFormData } from './orgchart/types';
import { useOrgChartData } from './orgchart/useOrgChartData';
import { useCanvasDragDrop } from './orgchart/useCanvasDragDrop';
import { OrgChartHeader } from './orgchart/OrgChartHeader';
import { OrgChartCanvas } from './orgchart/OrgChartCanvas';
import { NodeDetailModal } from './orgchart/NodeDetailModal';
import { NodeFormModal } from './orgchart/NodeFormModal';
import { MoveGestorModal } from './orgchart/MoveGestorModal';
import { DeleteNodeModal } from './orgchart/DeleteNodeModal';
import { Modal } from './ui/Modal';

export const OrgChartScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';
  const addNotification = useUIStore((s) => s.addNotification);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedNode, setSelectedNode] = useState<OrgProfile | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);

  const [formModalOpen, setFormModalOpen] = useState<boolean>(false);
  const [editingNode, setEditingNode] = useState<OrgProfile | null>(null);
  const [formData, setFormData] = useState<OrgNodeFormData>({
    fullName: '',
    cargo: '',
    departamento: '',
    email: '',
    gestorId: '',
  });

  const [moveModalOpen, setMoveModalOpen] = useState<boolean>(false);
  const [movingNode, setMovingNode] = useState<OrgProfile | null>(null);
  const [targetGestorId, setTargetGestorId] = useState<string>('');

  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [deletingNode, setDeletingNode] = useState<OrgProfile | null>(null);

  const [linkInfo, setLinkInfo] = useState<{ name: string; email: string; link: string } | null>(null);

  const { flatProfiles, nodePositions, setNodePositions, isLoading, fetchError, resetLayout, moveNode, saveNode, deleteNode } =
    useOrgChartData();

  const notify = (result: { ok: boolean; message: string }) =>
    addNotification({ type: result.ok ? 'success' : 'error', message: result.message });

  React.useEffect(() => {
    if (fetchError) addNotification({ type: 'error', message: `Erro ao carregar organograma: ${fetchError}` });
  }, [fetchError]);

  const handleReparent = async (sourceId: string, targetId: string) => {
    const sourceProfile = flatProfiles.find((p) => p.id === sourceId);
    const targetProfile = flatProfiles.find((p) => p.id === targetId);
    if (!sourceProfile || !targetProfile) return;

    const result = await moveNode(sourceId, targetId);
    if (result.ok) {
      addNotification({
        type: 'success',
        message: `Hierarquia atualizada! ${sourceProfile.fullName} agora se reporta a ${targetProfile.fullName}.`,
      });
    } else {
      notify(result);
    }
  };

  const {
    canvasRef,
    zoomLevel,
    zoomIn,
    zoomOut,
    resetZoom,
    activeDragId,
    hoveredTargetId,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    svgConnections,
  } = useCanvasDragDrop({
    enabled: isRH && isEditMode,
    flatProfiles,
    nodePositions,
    setNodePositions,
    onReparent: handleReparent,
  });

  const handleResetLayout = () => {
    resetLayout();
    addNotification({ type: 'success', message: 'Organograma reorganizado automaticamente com sucesso!' });
  };

  const handleOpenAddModal = (parentId: string | null = null) => {
    setEditingNode(null);
    setFormData({ fullName: '', cargo: '', departamento: '', email: '', gestorId: parentId || '' });
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (node: OrgProfile) => {
    setEditingNode(node);
    setFormData({
      fullName: node.fullName,
      cargo: node.cargo,
      departamento: node.departamento,
      email: node.email,
      gestorId: node.gestorId || '',
    });
    setFormModalOpen(true);
  };

  const handleSaveNode = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await saveNode(formData, editingNode);
    notify(result);
    if (result.ok) {
      setFormModalOpen(false);
      if (result.accessLink) {
        setLinkInfo({ name: formData.fullName, email: formData.email, link: result.accessLink });
      }
    }
  };

  const copyLink = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      addNotification({ type: 'success', message: 'Link copiado.' });
    } catch {
      addNotification({ type: 'error', message: 'Não foi possível copiar automaticamente — selecione e copie manualmente.' });
    }
  };

  const handleOpenMoveModal = (node: OrgProfile) => {
    setMovingNode(node);
    setTargetGestorId(node.gestorId || '');
    setMoveModalOpen(true);
  };

  const handleConfirmMove = async () => {
    if (!movingNode) return;
    const newGestor = targetGestorId.trim() !== '' ? targetGestorId : null;
    const gestorName = flatProfiles.find((p) => p.id === newGestor)?.fullName || 'Diretoria Executiva (Raíz)';

    const result = await moveNode(movingNode.id, newGestor);
    if (result.ok) {
      addNotification({ type: 'success', message: `"${movingNode.fullName}" agora se reporta a ${gestorName}.` });
      setMoveModalOpen(false);
      setMovingNode(null);
    } else {
      notify(result);
    }
  };

  const handleOpenDeleteModal = (node: OrgProfile) => {
    setDeletingNode(node);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingNode) return;
    const result = await deleteNode(deletingNode);
    notify(result);
    setDeleteModalOpen(false);
    if (selectedNode?.id === deletingNode.id) setSelectedNode(null);
    setDeletingNode(null);
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        <OrgChartHeader
          isRH={isRH}
          isEditMode={isEditMode}
          onToggleEditMode={() => setIsEditMode(!isEditMode)}
          onResetLayout={handleResetLayout}
          onAddRoot={() => handleOpenAddModal(null)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <OrgChartCanvas
          canvasRef={canvasRef}
          isLoading={isLoading}
          flatProfiles={flatProfiles}
          nodePositions={nodePositions}
          svgConnections={svgConnections}
          zoomLevel={zoomLevel}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onResetZoom={resetZoom}
          activeDragId={activeDragId}
          hoveredTargetId={hoveredTargetId}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onNodePointerDown={handlePointerDown}
          isRH={isRH}
          isEditMode={isEditMode}
          searchQuery={searchQuery}
          onSelectNode={setSelectedNode}
          onAddSubordinate={handleOpenAddModal}
          onEditNode={handleOpenEditModal}
          onMoveNode={handleOpenMoveModal}
          onDeleteNode={handleOpenDeleteModal}
        />

        {selectedNode && !formModalOpen && !moveModalOpen && !deleteModalOpen && (
          <NodeDetailModal
            node={selectedNode}
            gestorName={flatProfiles.find((p) => p.id === selectedNode.gestorId)?.fullName || 'Diretoria Executiva (Raíz)'}
            isRH={isRH}
            isEditMode={isEditMode}
            onClose={() => setSelectedNode(null)}
            onEdit={() => handleOpenEditModal(selectedNode)}
          />
        )}

        {formModalOpen && (
          <NodeFormModal
            editingNode={editingNode}
            formData={formData}
            setFormData={setFormData}
            flatProfiles={flatProfiles}
            onClose={() => setFormModalOpen(false)}
            onSubmit={handleSaveNode}
          />
        )}

        {moveModalOpen && movingNode && (
          <MoveGestorModal
            movingNode={movingNode}
            targetGestorId={targetGestorId}
            onTargetChange={setTargetGestorId}
            flatProfiles={flatProfiles}
            onClose={() => setMoveModalOpen(false)}
            onConfirm={handleConfirmMove}
          />
        )}

        {deleteModalOpen && deletingNode && (
          <DeleteNodeModal
            deletingNode={deletingNode}
            gestorName={flatProfiles.find((p) => p.id === deletingNode.gestorId)?.fullName || 'Diretoria Executiva'}
            onClose={() => setDeleteModalOpen(false)}
            onConfirm={handleConfirmDelete}
          />
        )}

        <Modal isOpen={!!linkInfo} onClose={() => setLinkInfo(null)} title={linkInfo ? `Colaborador "${linkInfo.name}" convidado` : ''}>
          {linkInfo && (
            <div className="space-y-3 text-xs">
              <p className="text-slate-600">
                Envie este link para <strong>{linkInfo.email}</strong>. Ele abre a tela para o colaborador definir a própria senha
                (nenhuma senha passa por aqui). O link expira depois de usado.
              </p>
              <textarea
                readOnly
                rows={4}
                value={linkInfo.link}
                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-800"
                onFocus={(e) => e.currentTarget.select()}
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setLinkInfo(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
                  Fechar
                </button>
                <button onClick={() => copyLink(linkInfo.link)} className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover">
                  Copiar link
                </button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
};

export default OrgChartScreen;
