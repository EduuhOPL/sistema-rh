import React from 'react';
import { Check, GripVertical, Pencil, Move, Trash2, UserPlus } from 'lucide-react';
import { NodePosition, OrgProfile } from './types';

interface NodeCardProps {
  node: OrgProfile;
  position: NodePosition;
  isRH: boolean;
  isEditMode: boolean;
  isBeingDragged: boolean;
  isHoveredTarget: boolean;
  isMatched: boolean;
  hasChildren: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
  onSelect: () => void;
  onAddSubordinate: () => void;
  onEdit: () => void;
  onMove: () => void;
  onDelete: () => void;
}

export const NodeCard: React.FC<NodeCardProps> = ({
  node,
  position,
  isRH,
  isEditMode,
  isBeingDragged,
  isHoveredTarget,
  isMatched,
  hasChildren,
  onPointerDown,
  onSelect,
  onAddSubordinate,
  onEdit,
  onMove,
  onDelete,
}) => (
  <div
    onPointerDown={onPointerDown}
    onClick={onSelect}
    style={{ left: `${position.x}px`, top: `${position.y}px`, width: '256px' }}
    className={`absolute rounded-xl bg-white border shadow-sm transition-shadow cursor-pointer z-10 ${
      isBeingDragged
        ? 'opacity-85 shadow-2xl ring-4 ring-accent/40 z-50 cursor-grabbing scale-105'
        : isHoveredTarget
        ? 'border-emerald-500 ring-4 ring-emerald-500/30 scale-105 z-40 shadow-xl bg-emerald-50/20'
        : isMatched
        ? 'bg-blue-50 border-accent ring-2 ring-accent z-20'
        : 'border-slate-200 hover:border-accent hover:shadow-md'
    }`}
  >
    {isHoveredTarget && (
      <div className="absolute inset-0 rounded-xl bg-emerald-500/10 border-2 border-dashed border-emerald-600 backdrop-blur-[1px] flex flex-col items-center justify-center p-2 z-30 pointer-events-none animate-pulse">
        <span className="text-[11px] font-extrabold text-emerald-900 bg-white/95 px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1.5 border border-emerald-300">
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span>Soltar para definir como Gestor</span>
        </span>
      </div>
    )}

    {node.gestorId && (
      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-accent border-2 border-white shadow-sm z-20" />
    )}

    {hasChildren && (
      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white shadow-sm z-20" />
    )}

    <div className="p-3.5 space-y-2">
      <div className="flex items-center gap-2.5">
        {isRH && isEditMode && (
          <div
            className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-accent transition-colors p-0.5"
            title="Clique e arraste para qualquer lugar no canvas"
          >
            <GripVertical className="w-4 h-4" />
          </div>
        )}

        {node.avatarUrl ? (
          <img
            src={node.avatarUrl}
            alt={node.fullName}
            className="w-10 h-10 rounded-full object-cover border border-slate-300 shadow-sm flex-shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {node.fullName.charAt(0)}
          </div>
        )}

        <div className="truncate flex-1">
          <h3 className="text-xs font-bold text-slate-800 hover:text-accent transition-colors truncate">
            {node.fullName}
          </h3>
          <p className="text-[11px] text-slate-500 truncate">{node.cargo}</p>
          <span className="inline-block mt-0.5 text-[9px] font-bold text-accent bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-100">
            {node.departamento}
          </span>
        </div>
      </div>

      {isRH && isEditMode && (
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={onAddSubordinate}
            className="p-1.5 rounded-lg bg-blue-50 text-accent hover:bg-blue-100 border border-blue-200 transition-colors"
            title="Adicionar Subordinado Direto"
          >
            <UserPlus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors"
            title="Editar Informações"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onMove}
            className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 transition-colors"
            title="Reatribuir Gestor Direto (Mover)"
          >
            <Move className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onDelete}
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
