import React from 'react';
import { Check, Palmtree } from 'lucide-react';
import { VacationRequestFormData } from './types';

interface RequestVacationModalProps {
  formData: VacationRequestFormData;
  setFormData: React.Dispatch<React.SetStateAction<VacationRequestFormData>>;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const RequestVacationModal: React.FC<RequestVacationModalProps> = ({ formData, setFormData, onClose, onSubmit }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <form onSubmit={onSubmit} className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-ink flex items-center gap-2">
          <Palmtree className="w-5 h-5 text-accent" />
          <span>Simulador e Solicitação de Férias CLT</span>
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Data Desejada de Início *</label>
          <input
            type="date"
            required
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
          />
          <span className="text-[10px] text-slate-500 mt-1 block">
            Obs: Pela CLT (Art. 134, § 3º), o início não pode ser na Quinta ou Sexta-feira.
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Quantidade de Dias de Gozo *</label>
          <select
            value={formData.durationDays}
            onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
            className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
          >
            <option value={30}>30 Dias Corridos (Período Integral)</option>
            <option value={20}>20 Dias Corridos</option>
            <option value={15}>15 Dias Corridos (1º Período Fracionado)</option>
            <option value={10}>10 Dias Corridos</option>
          </select>
        </div>

        <div className="space-y-3 pt-2">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="font-semibold text-slate-800 block">Vender 10 dias de Férias (Abono Pecuniário)</span>
              <span className="text-slate-500 text-[10px]">Art. 143 CLT — Converte 1/3 do período de férias em pagamento financeiro.</span>
            </div>
            <input
              type="checkbox"
              checked={formData.abonoPecuniario}
              onChange={(e) => setFormData({ ...formData, abonoPecuniario: e.target.checked })}
              className="w-4 h-4 text-accent rounded focus:ring-blue-500"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div>
              <span className="font-semibold text-slate-800 block">Adiantar 1ª Parcela do 13º Salário</span>
              <span className="text-slate-500 text-[10px]">Lei 4.749/65 — Pagamento de 50% da gratificação natalina nas férias.</span>
            </div>
            <input
              type="checkbox"
              checked={formData.advanceThirteenth}
              onChange={(e) => setFormData({ ...formData, advanceThirteenth: e.target.checked })}
              className="w-4 h-4 text-accent rounded focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-blue-900 space-y-1">
          <span className="font-bold block">Resumo do Período Simulado:</span>
          <div className="text-[11px] space-y-0.5 font-mono">
            <div>Dias de Descanso: <strong>{formData.durationDays} dias</strong></div>
            <div>Abono Pecuniário: <strong>{formData.abonoPecuniario ? '10 dias vendidos' : 'Não'}</strong></div>
            <div>1ª Parcela 13º: <strong>{formData.advanceThirteenth ? 'Sim (Incluída)' : 'Não'}</strong></div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
          Cancelar
        </button>
        <button type="submit" className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm flex items-center gap-1.5">
          <Check className="w-4 h-4" />
          <span>Enviar Solicitação ao Gestor</span>
        </button>
      </div>
    </form>
  </div>
);
