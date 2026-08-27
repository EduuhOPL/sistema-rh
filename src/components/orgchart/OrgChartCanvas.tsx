import React from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { NodePosition, OrgProfile } from './types';
import { NodeCard } from './NodeCard';

interface SvgConnection {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pathD: string;
  isDragging: boolean;
}

interface OrgChartCanvasProps {
  canvasRef: React.RefObject<HTMLDivElement>;
  isLoading: boolean;
  flatProfiles: OrgProfile[];
  nodePositions: Record<string, NodePosition>;
  svgConnections: SvgConnection[];
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  activeDragId: string | null;
  hoveredTargetId: string | null;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: () => void;
  onNodePointerDown: (e: React.PointerEvent, nodeId: string) => void;
  isRH: boolean;
  isEditMode: boolean;
  searchQuery: string;
  onSelectNode: (node: OrgProfile) => void;
  onAddSubordinate: (parentId: string) => void;
  onEditNode: (node: OrgProfile) => void;
  onMoveNode: (node: OrgProfile) => void;
  onDeleteNode: (node: OrgProfile) => void;
}

export const OrgChartCanvas: React.FC<OrgChartCanvasProps> = ({
  canvasRef,
  isLoading,
  flatProfiles,
  nodePositions,
  svgConnections,
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  activeDragId,
  hoveredTargetId,
  onPointerMove,
  onPointerUp,
  onNodePointerDown,
  isRH,
  isEditMode,
  searchQuery,
  onSelectNode,
  onAddSubordinate,
  onEditNode,
  onMoveNode,
  onDeleteNode,
}) => (
  <div
    ref={canvasRef}
    onPointerMove={onPointerMove}
    onPointerUp={onPointerUp}
    className="relative bg-slate-50 border border-slate-200 rounded-xl p-6 overflow-auto min-h-[480px] shadow-sm select-none bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px]"
  >
    {/* BARRA FLUTUANTE DE CONTROLE DE ZOOM DO CANVAS */}
    <div className="absolute bottom-4 right-4 z-40 flex items-center gap-1 bg-white/95 backdrop-blur-sm p-1.5 rounded-xl border border-slate-200 shadow-md text-xs">
      <button onClick={onZoomOut} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition-colors" title="Reduzir Zoom (−)">
        <ZoomOut className="w-4 h-4" />
      </button>
      <span className="px-2 font-mono font-bold text-slate-700 text-[11px]">{Math.round(zoomLevel * 100)}%</span>
      <button onClick={onZoomIn} className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 font-bold transition-colors" title="Aumentar Zoom (+)">
        <ZoomIn className="w-4 h-4" />
      </button>
      <button
        onClick={onResetZoom}
        className="px-2.5 py-1 hover:bg-slate-100 rounded-lg text-slate-600 font-bold text-[10px] transition-colors border-l border-slate-200"
        title="Resetar Zoom"
      >
        100%
      </button>
    </div>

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
            <path
              d={conn.pathD}
              stroke={conn.isDragging ? '#10B981' : '#2563EB'}
              strokeWidth={conn.isDragging ? '3.5' : '2.5'}
              strokeDasharray={conn.isDragging ? '6 4' : undefined}
              fill="none"
              className="transition-all duration-75 opacity-85"
            />
            <circle cx={conn.x1} cy={conn.y1} r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx={conn.x2} cy={conn.y2} r="4" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
          </g>
        ))}
      </svg>

      {isLoading ? (
        <div className="py-32 text-center text-slate-500 text-xs font-medium">Carregando estrutura do organograma...</div>
      ) : (
        flatProfiles.map((node) => {
          const pos = nodePositions[node.id] || { x: 100, y: 100 };
          const hasChildren = flatProfiles.some((p) => p.gestorId === node.id);
          const isMatched =
            searchQuery.trim() !== '' &&
            (node.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
              node.cargo.toLowerCase().includes(searchQuery.toLowerCase()) ||
              node.departamento.toLowerCase().includes(searchQuery.toLowerCase()));

          return (
            <NodeCard
              key={node.id}
              node={node}
              position={pos}
              isRH={isRH}
              isEditMode={isEditMode}
              isBeingDragged={activeDragId === node.id}
              isHoveredTarget={hoveredTargetId === node.id}
              isMatched={isMatched}
              hasChildren={hasChildren}
              onPointerDown={(e) => onNodePointerDown(e, node.id)}
              onSelect={() => onSelectNode(node)}
              onAddSubordinate={() => onAddSubordinate(node.id)}
              onEdit={() => onEditNode(node)}
              onMove={() => onMoveNode(node)}
              onDelete={() => onDeleteNode(node)}
            />
          );
        })
      )}
    </div>
  </div>
);
