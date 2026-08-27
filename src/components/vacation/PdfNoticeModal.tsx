import React from 'react';
import { Download, FileText } from 'lucide-react';

interface PdfNoticeModalProps {
  doc: { title: string; employee: string; period: string };
  onClose: () => void;
  onDownload: () => void;
}

export const PdfNoticeModal: React.FC<PdfNoticeModalProps> = ({ doc, onClose, onDownload }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
      <div className="flex justify-between items-center pb-3 border-b border-slate-100">
        <h3 className="text-base font-bold text-ink flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <span>Documento Oficial de Férias CLT (PDF)</span>
        </h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
          ✕
        </button>
      </div>

      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs font-mono">
        <div className="font-bold text-slate-800 text-sm border-b border-slate-200 pb-1">{doc.title}</div>
        <div>Colaborador: <strong>{doc.employee}</strong></div>
        <div>Período de Gozo: <strong>{doc.period}</strong></div>
        <div>Status do Documento: <strong className="text-emerald-600">Gerado & Assinado Digitalmente</strong></div>
      </div>

      <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
        O Aviso de Férias foi emitido com antecedência mínima de 30 dias conforme determina o Art. 135 da CLT.
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <button
          onClick={onDownload}
          className="px-4 py-2 bg-accent text-white text-xs font-bold rounded-xl hover:bg-accent-hover flex items-center gap-1.5 shadow-sm"
        >
          <Download className="w-4 h-4" />
          <span>Baixar Documento (PDF)</span>
        </button>
      </div>
    </div>
  </div>
);
