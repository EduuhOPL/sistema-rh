import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { getCompanyPolicy, saveCompanyPolicy } from '../../lib/pwa/offlineStorage';
import { useUIStore } from '../../store/useUIStore';

export interface CompanyPontoSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CompanyPontoSettingsModal: React.FC<CompanyPontoSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [facialMode, setFacialMode] = useState<'OBRIGATORIO' | 'OPCIONAL' | 'DESATIVADO'>('DESATIVADO');
  const [gpsTolerance, setGpsTolerance] = useState<number>(500);

  useEffect(() => {
    if (isOpen) {
      loadPolicy();
    }
  }, [isOpen]);

  const loadPolicy = async () => {
    const policy = await getCompanyPolicy();
    setFacialMode(policy.requireFacialRecognition);
    setGpsTolerance(policy.maxGpsToleranceMeters);
  };

  const handleSave = async () => {
    await saveCompanyPolicy({
      tenantId: 'default',
      requireFacialRecognition: facialMode,
      maxGpsToleranceMeters: gpsTolerance,
    });

    useUIStore.getState().addNotification({
      type: 'success',
      title: 'Configuração Salva',
      message: 'A política de ponto da empresa foi atualizada com sucesso.',
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Política de Registro de Ponto da Empresa"
      description="Defina se o reconhecimento facial e geolocalização são obrigatórios"
      size="md"
    >
      <div className="flex flex-col gap-5 py-1 font-sans text-ink">
        {/* Opção de Biometria Facial */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-ink">
            Reconhecimento Facial (Validação por Foto)
          </label>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'DESATIVADO', label: 'Desativado', desc: 'Apenas GPS' },
              { id: 'OPCIONAL', label: 'Opcional', desc: 'Escolha do Colaborador' },
              { id: 'OBRIGATORIO', label: 'Obrigatório', desc: 'Exige foto a cada ponto' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFacialMode(option.id as any)}
                className={`p-3 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                  facialMode === option.id
                    ? 'border-accent bg-accent-soft ring-1 ring-accent'
                    : 'border-line hover:bg-app-raised'
                }`}
              >
                <span className="text-xs font-bold text-ink">{option.label}</span>
                <span className="text-[10px] text-ink-muted leading-tight">{option.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tolerância de GPS */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-ink">
            Tolerância de Geolocalização (GPS em Metros)
          </label>
          <input
            type="number"
            value={gpsTolerance}
            onChange={(e) => setGpsTolerance(Number(e.target.value))}
            className="w-full rounded border border-line bg-app-surface px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
          />
          <span className="text-[11px] text-ink-faint">
            Distância máxima permitida em relação ao endereço cadastrado da empresa.
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-line">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave}>
            Salvar Política
          </Button>
        </div>
      </div>
    </Modal>
  );
};
