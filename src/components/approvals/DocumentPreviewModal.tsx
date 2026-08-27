import React from 'react';
import { Button, Modal } from '../ui';
import { ExternalLink } from 'lucide-react';

interface DocumentPreviewModalProps {
  url: string | null;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ url, onClose }) => (
  <Modal
    isOpen={!!url}
    onClose={onClose}
    title="Comprovante / Atestado Anexo"
    description="Visualização do documento enviado pelo colaborador"
    footer={
      <Button variant="outline" size="sm" onClick={onClose}>
        Fechar
      </Button>
    }
  >
    <div className="text-center py-6 space-y-4">
      <p className="text-xs text-ink-muted">Clique abaixo para abrir o documento original em uma nova aba.</p>
      <a
        href={url || '#'}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-accent text-accent-on font-semibold text-xs shadow-sm hover:bg-accent-hover"
      >
        <span>Abrir Documento Original</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  </Modal>
);
