import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import {
  Network,
  UserPlus,
  Pencil,
  Trash2,
  Move,
  Plus,
  Check,
  X,
  Search,
  Edit3,
  AlertTriangle,
  GripVertical,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  LayoutGrid,
  Sparkles,
  Maximize2
} from 'lucide-react';

// ==============================================================================
// TIPOS E INTERFACES DO ORGANOGRAMA HIERÁRQUICO
// ==============================================================================

export interface OrgProfile {
  id: string;
  fullName: string;
  cargo: string;
  departamento: string;
  email: string;
  avatarUrl: string;
  gestorId: string | null;
}

export interface NodePosition {
  x: number;
  y: number;
}

// Mock de fallback para carregamento do Organograma
const MOCK_PROFILES: OrgProfile[] = [
  {
    id: 'a1111111-1111-1111-1111-111111111111',
    fullName: 'Mariana Oliveira',
    cargo: 'Diretora de Recursos Humanos (CEO/Executive)',
    departamento: 'Diretoria Executiva',
    email: 'admin@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
    gestorId: null,
  },
  {
    id: 'b2222222-2222-2222-2222-222222222222',
    fullName: 'Carlos Eduardo Silva',
    cargo: 'Gerente de Engenharia & TI',
    departamento: 'Tecnologia da Informação',
    email: 'gestor@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    gestorId: 'a1111111-1111-1111-1111-111111111111',
  },
  {
    id: 'c3333333-3333-3333-3333-333333333333',
    fullName: 'Eduardo Souza',
    cargo: 'Engenheiro de Software Sênior',
    departamento: 'Tecnologia da Informação',
    email: 'colaborador1@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    gestorId: 'b2222222-2222-2222-2222-222222222222',
  },
  {
    id: 'c4444444-4444-4444-4444-444444444444',
    fullName: 'Beatriz Lima',
    cargo: 'UX/UI Designer Lead',
    departamento: 'Produto & Design',
    email: 'colaborador2@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    gestorId: 'b2222222-2222-2222-2222-222222222222',
  },
  {
    id: 'c5555555-5555-5555-5555-555555555555',
    fullName: 'Lucas Mendes',
    cargo: 'Analista Financeiro Pleno',
    departamento: 'Financeiro',
    email: 'colaborador3@rh.com',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    gestorId: 'a1111111-1111-1111-1111-111111111111',
  },
];

export const OrgChartScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS PRINCIPAIS DO CANVAS LIVRE
  // ----------------------------------------------------------------------------
  const [flatProfiles, setFlatProfiles] = useState<OrgProfile[]>([]);
  const [nodePositions, setNodePositions] = useState<Record<string, NodePosition>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedNode, setSelectedNode] = useState<OrgProfile | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);

  // Estados de Drag & Drop Livre em Tempo Real
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);

  // Estados dos Modais de Edição
  const [formModalOpen, setFormModalOpen] = useState<boolean>(false);
  const [editingNode, setEditingNode] = useState<OrgProfile | null>(null);
  const [formData, setFormData] = useState({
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

  const canvasRef = useRef<HTMLDivElement>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // ----------------------------------------------------------------------------
  // 1. CÁLCULO DE AUTO LAYOUT HIERÁRQUICO INICIAL (POSICIONAMENTO DE NÓS)
  // ----------------------------------------------------------------------------
  const calculateAutoLayout = useCallback((profiles: OrgProfile[]): Record<string, NodePosition> => {
    const positions: Record<string, NodePosition> = {};
    const cardWidth = 256;
    const horizontalGap = 24;
    const verticalGap = 110;
    const startY = 30;

    // Constrói mapa de filhos por gestor
    const childrenMap: Record<string, OrgProfile[]> = {};
    profiles.forEach((p) => {
      const parentId = p.gestorId || 'ROOT';
      if (!childrenMap[parentId]) childrenMap[parentId] = [];
      childrenMap[parentId].push(p);
    });

    // Função recursiva para calcular largura da sub-árvore
    const getSubtreeWidth = (nodeId: string): number => {
      const kids = childrenMap[nodeId] || [];
      if (kids.length === 0) return cardWidth;
      const totalKidsWidth = kids.reduce((sum, kid) => sum + getSubtreeWidth(kid.id), 0);
      const totalGaps = (kids.length - 1) * horizontalGap;
      return Math.max(cardWidth, totalKidsWidth + totalGaps);
    };

    // Posiciona recursivamente os nós
    const positionNode = (node: OrgProfile, currentX: number, currentY: number): number => {
      const kids = childrenMap[node.id] || [];
      const nodeSubtreeWidth = getSubtreeWidth(node.id);

      // Posição x centralizada para o nó atual
      const nodeX = currentX + nodeSubtreeWidth / 2 - cardWidth / 2;
      positions[node.id] = { x: Math.round(nodeX), y: Math.round(currentY) };

      if (kids.length > 0) {
        let kidX = currentX;
        kids.forEach((kid) => {
          const kidWidth = getSubtreeWidth(kid.id);
          positionNode(kid, kidX, currentY + verticalGap);
          kidX += kidWidth + horizontalGap;
        });
      }

      return nodeSubtreeWidth;
    };

    // Processa raízes
    const roots = childrenMap['ROOT'] || [];
    let startX = 100;
    roots.forEach((root) => {
      const rootWidth = positionNode(root, startX, startY);
      startX += rootWidth + horizontalGap * 2;
    });

    return positions;
  }, []);

  // ----------------------------------------------------------------------------
  // 2. CARREGAMENTO DOS PERFIS
  // ----------------------------------------------------------------------------
  const fetchProfiles = useCallback(async () => {
    setIsLoading(true);

    let loadedProfiles = MOCK_PROFILES;

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, cargo, departamento, email, gestor_id')
          .eq('is_active', true);

        if (!error && data && data.length > 0) {
          loadedProfiles = data.map((p: any) => ({
            id: p.id,
            fullName: p.full_name,
            cargo: p.cargo || 'Colaborador',
            departamento: p.departamento || 'Operacional',
            email: p.email,
            avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250`,
            gestorId: p.gestor_id || null,
          }));
        }
      } catch (err) {
        console.error('Erro ao buscar profiles:', err);
      }
    }

    setFlatProfiles(loadedProfiles);
    setNodePositions(calculateAutoLayout(loadedProfiles));
    setIsLoading(false);
  }, [calculateAutoLayout]);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  // Resetar Layout para Alinhamento Automático da Árvore
  const handleResetLayout = () => {
    setNodePositions(calculateAutoLayout(flatProfiles));
    showToast('Organograma reorganizado automaticamente com sucesso!', 'success');
  };

  // ----------------------------------------------------------------------------
  // 3. BUSCA DE SUBORDINADOS RECURSIVOS (ANTI-CICLOS)
  // ----------------------------------------------------------------------------
  const getDescendantIds = useCallback((nodeId: string, profiles: OrgProfile[]): string[] => {
    const children = profiles.filter((p) => p.gestorId === nodeId);
    let ids: string[] = [];
    for (const child of children) {
      ids.push(child.id);
      ids = ids.concat(getDescendantIds(child.id, profiles));
    }
    return ids;
  }, []);

  // ----------------------------------------------------------------------------
  // 4. MOTOR DE DRAG AND DROP EM TEMPO REAL NO CANVAS (POINTER EVENTS)
  // ----------------------------------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent, nodeId: string) => {
    if (!isRH || !isEditMode) return;
    e.stopPropagation();

    const cardPos = nodePositions[nodeId] || { x: 0, y: 0 };
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Calcula offset em relação ao zoom
    const mouseX = (e.clientX - rect.left) / zoomLevel;
    const mouseY = (e.clientY - rect.top) / zoomLevel;

    setActiveDragId(nodeId);
    setDragOffset({
      x: mouseX - cardPos.x,
      y: mouseY - cardPos.y,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDragId || !canvasRef.current) return;
    e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / zoomLevel;
    const mouseY = (e.clientY - rect.top) / zoomLevel;

    const newX = Math.max(20, Math.round(mouseX - dragOffset.x));
    const newY = Math.max(20, Math.round(mouseY - dragOffset.y));

    // Atualiza posição em tempo real do card sendo arrastado
    setNodePositions((prev) => ({
      ...prev,
      [activeDragId]: { x: newX, y: newY },
    }));

    // Verifica se está sobrevoando outro nó para re-parenting
    const draggedCardCenterX = newX + 128;
    const draggedCardCenterY = newY + 55;

    let foundTarget: string | null = null;

    flatProfiles.forEach((p) => {
      if (p.id === activeDragId) return;
      const targetPos = nodePositions[p.id];
      if (!targetPos) return;

      // Área do card alvo (256x110)
      if (
        draggedCardCenterX >= targetPos.x &&
        draggedCardCenterX <= targetPos.x + 256 &&
        draggedCardCenterY >= targetPos.y &&
        draggedCardCenterY <= targetPos.y + 110
      ) {
        // Validação anti-ciclo
        const descendants = getDescendantIds(activeDragId, flatProfiles);
        if (!descendants.includes(p.id)) {
          foundTarget = p.id;
        }
      }
    });

    setHoveredTargetId(foundTarget);
  };

  const handlePointerUp = async () => {
    if (!activeDragId) return;

    const sourceId = activeDragId;
    const targetId = hoveredTargetId;

    setActiveDragId(null);
    setHoveredTargetId(null);

    // Se soltou sobre um novo gestor válido
    if (targetId && targetId !== sourceId) {
      const sourceProfile = flatProfiles.find((p) => p.id === sourceId);
      const targetProfile = flatProfiles.find((p) => p.id === targetId);

      if (sourceProfile && targetProfile) {
        setFlatProfiles((prev) =>
          prev.map((p) => (p.id === sourceId ? { ...p, gestorId: targetId } : p))
        );

        if (isSupabaseConfigured) {
          await supabase
            .from('profiles')
            .update({ gestor_id: targetId })
            .eq('id', sourceId);
        }

        showToast(`Hierarquia atualizada! ${sourceProfile.fullName} agora se reporta a ${targetProfile.fullName}.`, 'success');
      }
    }
  };

  // Controles de Zoom
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.15, 1.5));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.15, 0.5));
  const handleResetZoom = () => setZoomLevel(1.0);

  // ----------------------------------------------------------------------------
  // 5. CÁLCULO DAS LINHAS CURVAS BEZIER SVG EM TEMPO REAL
  // ----------------------------------------------------------------------------
  const svgConnections = useMemo(() => {
    const lines: Array<{
      id: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      pathD: string;
      isDragging: boolean;
    }> = [];

    const cardWidth = 256;
    const cardHeight = 110;

    flatProfiles.forEach((p) => {
      if (!p.gestorId) return;

      const parentPos = nodePositions[p.gestorId];
      const childPos = nodePositions[p.id];

      if (parentPos && childPos) {
        // Saída da base do gestor (x1, y1)
        const x1 = parentPos.x + cardWidth / 2;
        const y1 = parentPos.y + cardHeight;

        // Entrada no topo do colaborador (x2, y2)
        const x2 = childPos.x + cardWidth / 2;
        const y2 = childPos.y;

        // Cálculo da curva Bezier suave
        const deltaY = Math.abs(y2 - y1) / 2;
        const cp1X = x1;
        const cp1Y = y1 + Math.max(deltaY, 30);
        const cp2X = x2;
        const cp2Y = y2 - Math.max(deltaY, 30);

        const pathD = `M ${x1} ${y1} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${x2} ${y2}`;

        lines.push({
          id: `${p.gestorId}-${p.id}`,
          x1,
          y1,
          x2,
          y2,
          pathD,
          isDragging: activeDragId === p.id || activeDragId === p.gestorId,
        });
      }
    });

    return lines;
  }, [flatProfiles, nodePositions, activeDragId]);

  // ----------------------------------------------------------------------------
  // 6. ESTADOS E FORMULÁRIOS DE MODAIS DE EDIÇÃO
  // ----------------------------------------------------------------------------
  const handleOpenAddModal = (parentId: string | null = null) => {
    setEditingNode(null);
    setFormData({
      fullName: '',
      cargo: '',
      departamento: '',
      email: '',
      gestorId: parentId || '',
    });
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

    if (!formData.fullName.trim()) return;

    const gestorVal = formData.gestorId.trim() !== '' ? formData.gestorId : null;

    if (editingNode) {
      const updatedList = flatProfiles.map((p) =>
        p.id === editingNode.id
          ? {
              ...p,
              fullName: formData.fullName,
              cargo: formData.cargo,
              departamento: formData.departamento,
              email: formData.email,
              gestorId: gestorVal,
            }
          : p
      );
      setFlatProfiles(updatedList);

      if (isSupabaseConfigured) {
        await supabase
          .from('profiles')
          .update({
            full_name: formData.fullName,
            cargo: formData.cargo,
            departamento: formData.departamento,
            email: formData.email,
            gestor_id: gestorVal,
          })
          .eq('id', editingNode.id);
      }

      showToast(`Colaborador "${formData.fullName}" atualizado com sucesso.`, 'success');
    } else {
      const newId = `usr-${Date.now()}`;
      const newProfile: OrgProfile = {
        id: newId,
        fullName: formData.fullName,
        cargo: formData.cargo || 'Novo Cargo',
        departamento: formData.departamento || 'Geral',
        email: formData.email || `novo.${Date.now()}@empresa.com`,
        avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250`,
        gestorId: gestorVal,
      };

      const updatedList = [...flatProfiles, newProfile];
      setFlatProfiles(updatedList);
      setNodePositions(calculateAutoLayout(updatedList));

      if (isSupabaseConfigured) {
        await supabase.from('profiles').insert([
          {
            id: newId,
            full_name: formData.fullName,
            cargo: formData.cargo,
            departamento: formData.departamento,
            email: formData.email,
            gestor_id: gestorVal,
            is_active: true,
          },
        ]);
      }

      showToast(`Novo colaborador "${formData.fullName}" inserido no organograma.`, 'success');
    }

    setFormModalOpen(false);
  };

  const handleOpenMoveModal = (node: OrgProfile) => {
    setMovingNode(node);
    setTargetGestorId(node.gestorId || '');
    setMoveModalOpen(true);
  };

  const handleConfirmMove = async () => {
    if (!movingNode) return;

    const newGestor = targetGestorId.trim() !== '' ? targetGestorId : null;

    setFlatProfiles((prev) =>
      prev.map((p) => (p.id === movingNode.id ? { ...p, gestorId: newGestor } : p))
    );

    if (isSupabaseConfigured) {
      await supabase
        .from('profiles')
        .update({ gestor_id: newGestor })
        .eq('id', movingNode.id);
    }

    const gestorName =
      flatProfiles.find((p) => p.id === newGestor)?.fullName || 'Diretoria Executiva (Raíz)';

    showToast(`"${movingNode.fullName}" agora se reporta a ${gestorName}.`, 'success');
    setMoveModalOpen(false);
    setMovingNode(null);
  };

  const handleOpenDeleteModal = (node: OrgProfile) => {
    setDeletingNode(node);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingNode) return;

    const parentGestorId = deletingNode.gestorId;

    const updatedList = flatProfiles
      .filter((p) => p.id !== deletingNode.id)
      .map((p) => (p.gestorId === deletingNode.id ? { ...p, gestorId: parentGestorId } : p));

    setFlatProfiles(updatedList);
    setNodePositions(calculateAutoLayout(updatedList));

    if (isSupabaseConfigured) {
      await supabase
        .from('profiles')
        .update({ gestor_id: parentGestorId })
        .eq('gestor_id', deletingNode.id);

      await supabase
        .from('profiles')
        .update({ is_active: false })
        .eq('id', deletingNode.id);
    }

    showToast(`Nó "${deletingNode.fullName}" removido do organograma.`, 'success');
    setDeleteModalOpen(false);
    setDeletingNode(null);
    if (selectedNode?.id === deletingNode.id) setSelectedNode(null);
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#2563EB] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER E BARRA DE CONTROLES DO RH */}
        <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <Network className="w-5 h-5 text-[#2563EB]" />
              </span>
              Organograma Canvas Livre (Estilo Figma & n8n)
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Canvas interativo com movimentação livre de nós e curvas SVG em tempo real.
            </p>
          </div>

          {/* CONTROLES DO RH ADMIN & BUSCA */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            
            {/* Alternador de Modo Edição para Admin RH */}
            {isRH && (
              <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                <button
                  onClick={() => setIsEditMode(!isEditMode)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                    isEditMode
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isEditMode ? 'Modo Edição Livre' : 'Ativar Edição Livre'}</span>
                </button>

                <button
                  onClick={handleResetLayout}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-all flex items-center gap-1.5"
                  title="Alinhar Nós Automaticamente"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Organizar Árvore</span>
                </button>

                {isEditMode && (
                  <button
                    onClick={() => handleOpenAddModal(null)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Novo Colaborador</span>
                  </button>
                )}
              </div>
            )}

            {/* Campo de Busca de Colaborador */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar colaborador ou cargo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB] transition-colors"
              />
            </div>
          </div>
        </header>

        {/* INSTRUÇÃO DE ARRASTO LIVRE PARA O USUÁRIO */}
        {isRH && isEditMode && (
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-blue-900 text-xs shadow-xs">
            <Sparkles className="w-5 h-5 text-[#2563EB] flex-shrink-0 animate-pulse" />
            <div>
              <strong className="block text-blue-900 font-bold">Modo Canvas Livre com Curvas SVG Ativado</strong>
              Clique e arraste qualquer card para qualquer lugar no espaço do canvas. As linhas azuis continuarão conectadas em tempo real. Solte sobre outro colaborador para alterar o gestor.
            </div>
          </div>
        )}

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div
            className={`p-4 rounded-xl border text-xs font-semibold flex justify-between items-center shadow-sm ${
              toast.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-red-600" />
              ) : (
                <Check className="w-4 h-4 text-emerald-600" />
              )}
              {toast.message}
            </span>
            <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">✕</button>
          </div>
        )}

        {/* CANVAS DE NÓS LIVRES COM OVERLAY SVG E CONTROLES DE ZOOM */}
        <div
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative bg-slate-50 border border-slate-200 rounded-xl p-6 overflow-auto min-h-[480px] shadow-sm select-none bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]"
        >
          {/* BARRA FLUTUANTE DE CONTROLE DE ZOOM DO CANVAS */}
          <div className="absolute bottom-4 right-4 z-40 flex items-center gap-1 bg-white/95 backdrop-blur-xs p-1.5 rounded-xl border border-slate-200 shadow-md text-xs">
            <button
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition-colors"
              title="Reduzir Zoom (−)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono font-bold text-slate-700 text-[11px]">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition-colors"
              title="Aumentar Zoom (+)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="px-2.5 py-1 hover:bg-slate-100 rounded-lg text-slate-600 font-bold text-[10px] transition-colors border-l border-slate-200"
              title="Resetar Zoom"
            >
              100%
            </button>
          </div>

          {/* ÁREA ESCALÁVEL DO CANVAS COM CARDS E SVG CONNECTOR LAYER */}
          <div
            className="transition-transform duration-75 origin-top-left relative min-w-[1200px] min-h-[750px]"
            style={{ transform: `scale(${zoomLevel})` }}
          >
            {/* OVERLAY SVG COM LINHAS CURVAS BEZIER EM TEMPO REAL */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
              <defs>
                <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>

              {svgConnections.map((conn) => (
                <g key={conn.id}>
                  {/* Linha Curva Principal */}
                  <path
                    d={conn.pathD}
                    stroke={conn.isDragging ? '#10B981' : '#2563EB'}
                    strokeWidth={conn.isDragging ? '3.5' : '2.5'}
                    strokeDasharray={conn.isDragging ? '6 4' : undefined}
                    fill="none"
                    className="transition-all duration-75 opacity-85"
                  />

                  {/* Handle Circular de Saída (Base do Gestor) */}
                  <circle cx={conn.x1} cy={conn.y1} r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />

                  {/* Handle Circular de Entrada (Topo do Colaborador) */}
                  <circle cx={conn.x2} cy={conn.y2} r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
                </g>
              ))}
            </svg>

            {/* LISTAGEM DOS NÓS COM POSICIONAMENTO LIVRE (ABSOLUTO X, Y) */}
            {isLoading ? (
              <div className="py-32 text-center text-slate-500 text-xs font-medium">
                Carregando estrutura do organograma...
              </div>
            ) : (
              flatProfiles.map((node) => {
                const pos = nodePositions[node.id] || { x: 100, y: 100 };
                const isBeingDragged = activeDragId === node.id;
                const isHoveredTarget = hoveredTargetId === node.id;
                const hasChildren = flatProfiles.some((p) => p.gestorId === node.id);

                const isMatched =
                  searchQuery.trim() !== '' &&
                  (node.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    node.cargo.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    node.departamento.toLowerCase().includes(searchQuery.toLowerCase()));

                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => handlePointerDown(e, node.id)}
                    onClick={() => setSelectedNode(node)}
                    style={{
                      left: `${pos.x}px`,
                      top: `${pos.y}px`,
                      width: '256px',
                    }}
                    className={`absolute rounded-xl bg-white border shadow-sm transition-shadow cursor-pointer z-10 ${
                      isBeingDragged
                        ? 'opacity-85 shadow-2xl ring-4 ring-[#2563EB]/40 z-50 cursor-grabbing scale-105'
                        : isHoveredTarget
                        ? 'border-emerald-500 ring-4 ring-emerald-500/30 scale-105 z-40 shadow-xl bg-emerald-50/20'
                        : isMatched
                        ? 'bg-blue-50 border-[#2563EB] ring-2 ring-[#2563EB] z-20'
                        : 'border-slate-200 hover:border-[#2563EB] hover:shadow-md'
                    }`}
                  >
                    {/* OVERLAY VISUAL AO SOBREVOAR GESTOR ALVO */}
                    {isHoveredTarget && (
                      <div className="absolute inset-0 rounded-xl bg-emerald-500/10 border-2 border-dashed border-emerald-600 backdrop-blur-[1px] flex flex-col items-center justify-center p-2 z-30 pointer-events-none animate-pulse">
                        <span className="text-[11px] font-extrabold text-emerald-900 bg-white/95 px-2.5 py-1 rounded-lg shadow-xs flex items-center gap-1.5 border border-emerald-300">
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Soltar para definir como Gestor</span>
                        </span>
                      </div>
                    )}

                    {/* PIN HANDLES VISUAIS (ESTILO FIGMA / N8N) */}
                    {node.gestorId && (
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#2563EB] border-2 border-white shadow-xs z-20" />
                    )}

                    {hasChildren && (
                      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-xs z-20" />
                    )}

                    {/* CONTEÚDO DO CARD DO COLABORADOR */}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center gap-2.5">
                        {isRH && isEditMode && (
                          <div
                            className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-[#2563EB] transition-colors p-0.5"
                            title="Clique e arraste para qualquer lugar no canvas"
                          >
                            <GripVertical className="w-4 h-4" />
                          </div>
                        )}

                        <img
                          src={node.avatarUrl}
                          alt={node.fullName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-xs flex-shrink-0"
                        />

                        <div className="truncate flex-1">
                          <h3 className="text-xs font-bold text-slate-800 hover:text-[#2563EB] transition-colors truncate">
                            {node.fullName}
                          </h3>
                          <p className="text-[11px] text-slate-500 truncate">{node.cargo}</p>
                          <span className="inline-block mt-0.5 text-[9px] font-bold text-[#2563EB] bg-blue-50 px-1.5 py-0.2 rounded-md border border-blue-100">
                            {node.departamento}
                          </span>
                        </div>
                      </div>

                      {/* BARRA FLUTUANTE DE AÇÕES DO RH ADMIN */}
                      {isRH && isEditMode && (
                        <div
                          className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => handleOpenAddModal(node.id)}
                            className="p-1.5 rounded-lg bg-blue-50 text-[#2563EB] hover:bg-blue-100 border border-blue-200 transition-colors"
                            title="Adicionar Subordinado Direto"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenEditModal(node)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
                            title="Editar Informações"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenMoveModal(node)}
                            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors"
                            title="Reatribuir Gestor Direto (Mover)"
                          >
                            <Move className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleOpenDeleteModal(node)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition-colors"
                            title="Remover do Organograma"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* MODAL DE DETALHES DO COLABORADOR */}
        {selectedNode && !formModalOpen && !moveModalOpen && !deleteModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedNode.avatarUrl}
                    alt={selectedNode.fullName}
                    className="w-12 h-12 rounded-full object-cover border border-slate-300"
                  />
                  <div>
                    <h3 className="text-base font-bold text-slate-800">{selectedNode.fullName}</h3>
                    <p className="text-xs text-slate-500">{selectedNode.cargo}</p>
                    <span className="inline-block mt-0.5 text-[10px] font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                      {selectedNode.departamento}
                    </span>
                  </div>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1.5 font-mono text-slate-700">
                <div>E-mail: <strong className="text-slate-800">{selectedNode.email}</strong></div>
                <div>ID Único: <strong className="text-slate-500">{selectedNode.id}</strong></div>
                <div>
                  Gestor Direto:{' '}
                  <strong className="text-[#2563EB]">
                    {flatProfiles.find((p) => p.id === selectedNode.gestorId)?.fullName || 'Diretoria Executiva (Raíz)'}
                  </strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                {isRH && isEditMode && (
                  <button
                    onClick={() => handleOpenEditModal(selectedNode)}
                    className="px-4 py-2 bg-[#2563EB] text-white text-xs font-bold rounded-xl hover:bg-blue-700 flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar Informações</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedNode(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE ADICIONAR / EDITAR NÓ */}
        {formModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveNode}
              className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#2563EB]" />
                  <span>{editingNode ? 'Editar Integrante do Organograma' : 'Adicionar Novo Colaborador'}</span>
                </h3>
                <button type="button" onClick={() => setFormModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Ex: Mariana Oliveira"
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cargo / Função *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.cargo}
                      onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                      placeholder="Ex: Gerente de TI"
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Departamento *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.departamento}
                      onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
                      placeholder="Ex: Tecnologia da Informação"
                      className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    E-mail Corporativo
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="colaborador@empresa.com"
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Gestor Direto (Líder Superior)
                  </label>
                  <select
                    value={formData.gestorId}
                    onChange={(e) => setFormData({ ...formData, gestorId: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="">Nenhum / Diretoria Executiva (Nó Raíz)</option>
                    {flatProfiles
                      .filter((p) => !editingNode || (p.id !== editingNode.id && !getDescendantIds(editingNode.id, flatProfiles).includes(p.id)))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} — {p.cargo}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingNode ? 'Salvar Alterações' : 'Cadastrar no Organograma'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL DE REATRIBUIÇÃO DE GESTOR */}
        {moveModalOpen && movingNode && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Move className="w-5 h-5 text-amber-600" />
                  <span>Reatribuir Gestor Direto</span>
                </h3>
                <button type="button" onClick={() => setMoveModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-slate-500 block">Colaborador a ser movido:</span>
                  <p className="font-bold text-slate-800 text-sm">{movingNode.fullName}</p>
                  <p className="text-slate-500">{movingNode.cargo}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Selecione o Novo Gestor Direto:
                  </label>
                  <select
                    value={targetGestorId}
                    onChange={(e) => setTargetGestorId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="">Sem Gestor / Promover a Nó Raíz (Diretoria)</option>
                    {flatProfiles
                      .filter(
                        (p) =>
                          p.id !== movingNode.id &&
                          !getDescendantIds(movingNode.id, flatProfiles).includes(p.id)
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} — {p.cargo}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setMoveModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMove}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirmar Mudança</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
        {deleteModalOpen && deletingNode && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <span>Remover Nó do Organograma</span>
                </h3>
                <button type="button" onClick={() => setDeleteModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-3 text-xs">
                <p className="text-slate-700">
                  Tem certeza que deseja remover <strong className="text-slate-800">{deletingNode.fullName}</strong> do organograma corporativo?
                </p>
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 leading-relaxed">
                  Caso este colaborador tenha subordinados, eles serão automaticamente reatribuídos ao gestor superior ({flatProfiles.find(p => p.id === deletingNode.gestorId)?.fullName || 'Diretoria Executiva'}).
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remover Nó</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default OrgChartScreen;
