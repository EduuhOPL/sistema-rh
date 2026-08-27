import React from 'react';
import { Check, Move } from 'lucide-react';
import { OrgProfile } from './types';
import { getDescendantIds } from './layoutEngine';

interface MoveGestorModalProps {
  movingNode: OrgProfile;
  targetGestorId: string;
  onTargetChange: (id: string) => void;
  flatProfiles: OrgProfile[];
  onClose: () => void;
  onConfirm: () => void;
}

export const MoveGestorModal: React.FC<MoveGestorModalProps> = ({
  movingNode,
  targetGestorId,
  onTargetChange,
  flatProfiles,
  onClose,
  onConfirm,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white border border-slate-200 w-full max-w-md rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <Move className="w-5 h-5 text-amber-600" />
          <span>Reatribuir Gestor Direto</span>
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="space-y-3 text-xs">
        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
          <span className="text-slate-500 block">Colaborador a ser movido:</span>
          <p className="font-bold text-slate-800 text-sm">{movingNode.fullName}</p>
          <p className="text-slate-500">{movingNode.cargo}</p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Selecione o Novo Gestor Direto:</label>
          <select
            value={targetGestorId}
            onChange={(e) => onTargetChange(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          >
            <option value="">Sem Gestor / Promover a Nó Raíz (Diretoria)</option>
            {flatProfiles
              .filter((p) => p.id !== movingNode.id && !getDescendantIds(movingNode.id, flatProfiles).includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — {p.cargo}
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-sm flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          <span>Confirmar Mudança</span>
        </button>
      </div>
    </div>
  </div>
);
