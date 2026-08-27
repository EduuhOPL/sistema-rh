import React from 'react';
import { Award, Printer } from 'lucide-react';
import { CertificateData } from './types';

interface CertificateModalProps {
  certificate: CertificateData;
  onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ certificate, onClose }) => (
  <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-xl p-8 shadow-lg space-y-6 relative overflow-hidden text-slate-800">
      <div className="border-4 border-double border-amber-400 p-6 rounded-xl bg-slate-50 text-center space-y-4">
        <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full mx-auto flex items-center justify-center">
          <Award className="w-6 h-6 text-amber-700" />
        </div>
        <h3 className="text-xs uppercase font-bold tracking-widest text-amber-700">CERTIFICADO DIGITAL DE CONCLUSÃO DE TREINAMENTO</h3>

        <p className="text-xs text-slate-500">Certificamos para os devidos fins que</p>
        <h2 className="text-2xl font-bold text-slate-800 tracking-tight">{certificate.studentName}</h2>

        <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
          concluiu com êxito a Trilha de Capacitação Corporativa{' '}
          <strong className="text-accent">"{certificate.trainingTitle}"</strong> com carga horária total de{' '}
          <strong className="text-slate-800 font-mono">{certificate.workload} horas</strong>.
        </p>

        <div className="pt-4 flex justify-between items-center text-[11px] font-mono text-slate-500 border-t border-slate-200">
          <div>Data: {new Date(certificate.completedAt).toLocaleDateString('pt-BR')}</div>
          <div className="text-amber-700 font-bold">{certificate.code}</div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">
          Fechar
        </button>
        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-2"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir / Salvar PDF</span>
        </button>
      </div>
    </div>
  </div>
);
