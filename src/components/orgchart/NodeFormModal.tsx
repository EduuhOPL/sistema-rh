import React from 'react';
import { Check, UserPlus } from 'lucide-react';
import { OrgNodeFormData, OrgProfile } from './types';
import { getDescendantIds } from './layoutEngine';

interface NodeFormModalProps {
  editingNode: OrgProfile | null;
  formData: OrgNodeFormData;
  setFormData: React.Dispatch<React.SetStateAction<OrgNodeFormData>>;
  flatProfiles: OrgProfile[];
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const NodeFormModal: React.FC<NodeFormModalProps> = ({
  editingNode,
  formData,
  setFormData,
  flatProfiles,
  onClose,
  onSubmit,
}) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <form onSubmit={onSubmit} className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-accent" />
          <span>{editingNode ? 'Editar Integrante do Organograma' : 'Adicionar Novo Colaborador'}</span>
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
          <input
            type="text"
            required
            value={formData.fullName}
            onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
            placeholder="Ex: Mariana Oliveira"
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Cargo / Função *</label>
            <input
              type="text"
              required
              value={formData.cargo}
              onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
              placeholder="Ex: Gerente de TI"
              className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Departamento *</label>
            <input
              type="text"
              required
              value={formData.departamento}
              onChange={(e) => setFormData({ ...formData, departamento: e.target.value })}
              placeholder="Ex: Tecnologia da Informação"
              className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Corporativo {!editingNode && '*'}</label>
          <input
            type="email"
            required={!editingNode}
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="colaborador@empresa.com"
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          />
          {!editingNode && (
            <p className="mt-1 text-[11px] text-slate-500">É para este e-mail que vai o link de acesso do colaborador.</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Gestor Direto (Líder Superior)</label>
          <select
            value={formData.gestorId}
            onChange={(e) => setFormData({ ...formData, gestorId: e.target.value })}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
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
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
          Cancelar
        </button>
        <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm flex items-center gap-1.5">
          <Check className="w-4 h-4" />
          <span>{editingNode ? 'Salvar Alterações' : 'Cadastrar no Organograma'}</span>
        </button>
      </div>
    </form>
  </div>
);
