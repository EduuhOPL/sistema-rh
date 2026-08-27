import { useMemo, useRef, useState } from 'react';
import { NodePosition, OrgProfile } from './types';
import { CARD_HEIGHT, CARD_WIDTH, getDescendantIds } from './layoutEngine';

interface UseCanvasDragDropArgs {
  enabled: boolean;
  flatProfiles: OrgProfile[];
  nodePositions: Record<string, NodePosition>;
  setNodePositions: React.Dispatch<React.SetStateAction<Record<string, NodePosition>>>;
  onReparent: (sourceId: string, targetId: string) => void;
}

export function useCanvasDragDrop({
  enabled,
  flatProfiles,
  nodePositions,
  setNodePositions,
  onReparent,
}: UseCanvasDragDropArgs) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);

  const handlePointerDown = (e: React.PointerEvent, nodeId: string) => {
    if (!enabled) return;
    e.stopPropagation();

    const cardPos = nodePositions[nodeId] || { x: 0, y: 0 };
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = (e.clientX - rect.left) / zoomLevel;
    const mouseY = (e.clientY - rect.top) / zoomLevel;

    setActiveDragId(nodeId);
    setDragOffset({ x: mouseX - cardPos.x, y: mouseY - cardPos.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeDragId || !canvasRef.current) return;
    e.preventDefault();

    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = (e.clientX - rect.left) / zoomLevel;
    const mouseY = (e.clientY - rect.top) / zoomLevel;

    const newX = Math.max(20, Math.round(mouseX - dragOffset.x));
    const newY = Math.max(20, Math.round(mouseY - dragOffset.y));

    setNodePositions((prev) => ({ ...prev, [activeDragId]: { x: newX, y: newY } }));

    const draggedCardCenterX = newX + CARD_WIDTH / 2;
    const draggedCardCenterY = newY + CARD_HEIGHT / 2;

    let foundTarget: string | null = null;

    flatProfiles.forEach((p) => {
      if (p.id === activeDragId) return;
      const targetPos = nodePositions[p.id];
      if (!targetPos) return;

      if (
        draggedCardCenterX >= targetPos.x &&
        draggedCardCenterX <= targetPos.x + CARD_WIDTH &&
        draggedCardCenterY >= targetPos.y &&
        draggedCardCenterY <= targetPos.y + CARD_HEIGHT
      ) {
        const descendants = getDescendantIds(activeDragId, flatProfiles);
        if (!descendants.includes(p.id)) {
          foundTarget = p.id;
        }
      }
    });

    setHoveredTargetId(foundTarget);
  };

  const handlePointerUp = () => {
    if (!activeDragId) return;

    const sourceId = activeDragId;
    const targetId = hoveredTargetId;

    setActiveDragId(null);
    setHoveredTargetId(null);

    if (targetId && targetId !== sourceId) {
      onReparent(sourceId, targetId);
    }
  };

  const zoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.15, 1.5));
  const zoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.15, 0.5));
  const resetZoom = () => setZoomLevel(1.0);

  // Cálculo das linhas curvas Bezier SVG em tempo real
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

    flatProfiles.forEach((p) => {
      if (!p.gestorId) return;

      const parentPos = nodePositions[p.gestorId];
      const childPos = nodePositions[p.id];

      if (parentPos && childPos) {
        const x1 = parentPos.x + CARD_WIDTH / 2;
        const y1 = parentPos.y + CARD_HEIGHT;
        const x2 = childPos.x + CARD_WIDTH / 2;
        const y2 = childPos.y;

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

  return {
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
  };
}
