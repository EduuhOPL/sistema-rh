import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';

interface TransmissionBlockedModalProps {
  message: string;
  onClose: () => void;
}

export const TransmissionBlockedModal: React.FC<TransmissionBlockedModalProps> = ({ message, onClose }) => (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-app-raised rounded-2xl border border-line max-w-md w-full p-6 space-y-4 shadow-2xl">
      <div className="flex items-center gap-3">
        <div className="p-3 rounded-xl bg-accent-soft text-accent">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-ink">Certificado Digital Pendente</h3>
          <span className="text-xs text-ink-muted">Validação de Segurança do Gateway</span>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-app text-xs text-ink-muted whitespace-pre-line leading-relaxed font-sans border border-line">
        {message}
      </div>

      <div className="flex justify-end pt-2">
        <Button variant="primary" size="sm" onClick={onClose}>
          Entendido
        </Button>
      </div>
    </div>
  </div>
);
