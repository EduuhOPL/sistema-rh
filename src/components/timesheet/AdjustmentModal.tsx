import React from 'react';
import { DayTimesheet, SingleTimeAdjustmentFormData } from './types';
import { SLOT_LABELS } from './constants';
import { AdjustmentType } from '../../types/rh';

interface AdjustmentModalProps {
  isOpen: boolean;
  selectedDay: DayTimesheet | null;
  employeeFullName?: string;
  formData: SingleTimeAdjustmentFormData;
  setFormData: React.Dispatch<React.SetStateAction<SingleTimeAdjustmentFormData>>;
  isManagerOrAdmin: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdjustmentModal: React.FC<AdjustmentModalProps> = ({
  isOpen,
  selectedDay,
  employeeFullName,
  formData,
  setFormData,
  isManagerOrAdmin,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  if (!isOpen || !selectedDay) return null;

  return (
    <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-app-surface border border-line w-full max-w-md rounded-2xl shadow-lg overflow-hidden p-6 space-y-4 text-ink">
        {/* CABEÇALHO DO MODAL */}
        <div className="flex justify-between items-center pb-3 border-b border-line">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-accent bg-accent-soft px-2 py-0.5 rounded border border-accent/20">
              Portaria 671/MTP - {SLOT_LABELS[formData.slot]}
            </span>
            <h3 className="text-base font-bold text-ink mt-1 flex items-center gap-2">Tratamento de Ponto Eletrônico</h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Colaborador: <strong className="text-ink">{employeeFullName}</strong> | Data:{' '}
              <strong className="text-ink">{selectedDay.date}</strong>
            </p>
          </div>
          <button onClick={onClose} className="text-ink-faint hover:text-ink text-sm p-1 rounded hover:bg-app-raised">
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {/* CAMPO DE HORÁRIO TRATADO (SEM PADRÃO HARDCODED) */}
          <div className="bg-app-raised p-4 rounded-xl border border-line space-y-2">
            <label className="block text-xs font-bold text-ink text-center uppercase">
              Informe / Altere a Hora de {SLOT_LABELS[formData.slot]}
            </label>
            <input
              type="time"
              required
              autoFocus
              value={formData.targetTime}
              onChange={(e) => setFormData({ ...formData, targetTime: e.target.value })}
              className="w-full text-center text-2xl font-mono font-extrabold text-ink bg-app-surface border border-line rounded p-3 focus:outline-none focus:border-accent shadow-inner"
            />
            <span className="text-[11px] text-ink-muted block text-center">
              Insira as horas e minutos exatos para o tratamento legal desta marcação.
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1">Motivo / Tipo de Tratamento *</label>
            <select
              value={formData.adjustmentType}
              onChange={(e) => setFormData({ ...formData, adjustmentType: e.target.value as AdjustmentType })}
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
            >
              <option value="ESQUECIMENTO_PONTO">Esquecimento de Marcação</option>
              <option value="ATESTADO_MEDICO">Atestado Médico / Licença</option>
              <option value="SOLICITACAO_FOLGA">Solicitação de Folga / Abono</option>
              <option value="ERRO_SISTEMA">Erro de Leitor / App</option>
              <option value="OUTROS">Outros</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink mb-1">Justificativa Exigida pela Portaria 671 *</label>
            <textarea
              required
              rows={2}
              value={formData.justificativa}
              onChange={(e) => setFormData({ ...formData, justificativa: e.target.value })}
              placeholder="Descreva a justificativa legal detalhada do tratamento..."
              className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
            />
          </div>

          {/* Opção exclusiva para Gestor / RH Admin */}
          {isManagerOrAdmin && (
            <div className="p-3 bg-app-raised border border-line rounded flex items-center gap-3">
              <input
                type="checkbox"
                id="approveImmediately"
                checked={formData.approveImmediately}
                onChange={(e) => setFormData({ ...formData, approveImmediately: e.target.checked })}
                className="w-4 h-4 text-accent rounded focus:ring-accent cursor-pointer"
              />
              <label htmlFor="approveImmediately" className="text-xs font-bold text-ink cursor-pointer">
                Aprovar e atualizar este horário no espelho imediatamente
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-ink mb-1">Anexar Comprovante / Atestado (Opcional)</label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
              className="w-full bg-app-raised border border-line rounded p-2 text-xs text-ink-muted"
            />
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded text-xs font-semibold text-ink-muted hover:bg-app-raised"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm"
            >
              {isSubmitting
                ? 'Processando...'
                : isManagerOrAdmin && formData.approveImmediately
                ? 'Salvar e Gravar'
                : 'Enviar Solicitação'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
