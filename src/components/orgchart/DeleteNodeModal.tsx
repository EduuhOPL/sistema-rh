import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { OrgProfile } from './types';

interface DeleteNodeModalProps {
  deletingNode: OrgProfile;
  gestorName: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const DeleteNodeModal: React.FC<DeleteNodeModalProps> = ({ deletingNode, gestorName, onClose, onConfirm }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600" />
          <span>Remover Nó do Organograma</span>
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="space-y-3 text-xs">
        <p className="text-slate-700">
          Tem certeza que deseja remover <strong className="text-slate-800">{deletingNode.fullName}</strong> do
          organograma corporativo?
        </p>
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 leading-relaxed">
          Caso este colaborador tenha subordinados, eles serão automaticamente reatribuídos ao gestor superior (
          {gestorName}).
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-sm flex items-center gap-1.5"
        >
          <Trash2 className="w-4 h-4" />
          <span>Remover Nó</span>
        </button>
      </div>
    </div>
  </div>
);
