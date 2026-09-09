import React from 'react';
import { Pencil } from 'lucide-react';
import { OrgProfile } from './types';

interface NodeDetailModalProps {
  node: OrgProfile;
  gestorName: string;
  isRH: boolean;
  isEditMode: boolean;
  onClose: () => void;
  onEdit: () => void;
}

export const NodeDetailModal: React.FC<NodeDetailModalProps> = ({
  node,
  gestorName,
  isRH,
  isEditMode,
  onClose,
  onEdit,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          {node.avatarUrl ? (
            <img src={node.avatarUrl} alt={node.fullName} className="w-12 h-12 rounded-full object-cover border border-slate-300" />
          ) : (
            <div className="w-12 h-12 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-sm flex-shrink-0">
              {node.fullName.charAt(0)}
            </div>
          )}
          <div>
            <h3 className="text-base font-bold text-slate-800">{node.fullName}</h3>
            <p className="text-xs text-slate-500">{node.cargo}</p>
            <span className="inline-block mt-0.5 text-[10px] font-bold text-accent bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
              {node.departamento}
            </span>
          </div>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1.5 font-mono text-slate-700">
        <div>
          E-mail: <strong className="text-slate-800">{node.email}</strong>
        </div>
        <div>
          ID Único: <strong className="text-slate-500">{node.id}</strong>
        </div>
        <div>
          Gestor Direto: <strong className="text-accent">{gestorName}</strong>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
        {isRH && isEditMode && (
          <button
            onClick={onEdit}
            className="px-4 py-2 bg-accent text-white text-xs font-bold rounded-xl hover:bg-accent-hover flex items-center gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editar Informações</span>
          </button>
        )}
        <button
          onClick={onClose}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors"
        >
          Fechar
        </button>
      </div>
    </div>
  </div>
);
