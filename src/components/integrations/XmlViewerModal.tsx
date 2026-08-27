import React from 'react';
import { FileCode, X, Download } from 'lucide-react';
import { Button } from '../ui/Button';
import { XmlViewerState } from './types';

interface XmlViewerModalProps {
  data: XmlViewerState;
  onClose: () => void;
}

export const XmlViewerModal: React.FC<XmlViewerModalProps> = ({ data, onClose }) => (
  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-app-raised rounded-2xl border border-line max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl">
      <div className="p-4 border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileCode className="w-5 h-5 text-accent" />
          <span className="text-sm font-bold text-ink">{data.title}</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-line text-ink-muted hover:text-ink transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>
      <div className="p-4 overflow-auto flex-1 font-mono text-[11px] bg-app text-ink rounded-b-2xl">
        <pre className="whitespace-pre-wrap">{data.xml}</pre>
      </div>
      <div className="p-3 border-t border-line flex justify-end gap-2 bg-app-raised rounded-b-2xl">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const blob = new Blob([data.xml], { type: 'application/xml;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${data.title.replace(/\s+/g, '_')}.xml`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
          leftIcon={<Download className="w-3.5 h-3.5" />}
        >
          Baixar XML
        </Button>
        <Button variant="primary" size="sm" onClick={onClose}>
          Fechar
        </Button>
      </div>
    </div>
  </div>
);
