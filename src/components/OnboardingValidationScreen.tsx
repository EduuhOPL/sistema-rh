import React, { useState } from 'react';
import { Search, Check } from 'lucide-react';

export interface PendingCandidate {
  id: string;
  fullName: string;
  cpf: string;
  birthDate: string;
  rgNumber: string;
  motherName: string;
  cargo: string;
  departamento: string;
  submissionDate: string;
  ocrConfidence: number;
  docUrl: string;
  status: 'PENDING_VALIDATION' | 'APPROVED' | 'REJECTED';
}

const MOCK_CANDIDATES: PendingCandidate[] = [
  {
    id: 'cand-001',
    fullName: 'Mariana Oliveira da Silva',
    cpf: '123.456.789-00',
    birthDate: '1995-04-15',
    rgNumber: '12.345.678-9',
    motherName: 'Ana Lucia Oliveira da Silva',
    cargo: 'Analista de RH Pleno',
    departamento: 'Recursos Humanos',
    submissionDate: '2026-08-11T14:00:00Z',
    ocrConfidence: 97.8,
    docUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=600',
    status: 'PENDING_VALIDATION',
  },
  {
    id: 'cand-002',
    fullName: 'Carlos Eduardo Santos',
    cpf: '987.654.321-11',
    birthDate: '1990-08-22',
    rgNumber: '45.678.901-2',
    motherName: 'Maria Regina Santos',
    cargo: 'Desenvolvedor Frontend Sênior',
    departamento: 'Tecnologia da Informação',
    submissionDate: '2026-08-10T16:30:00Z',
    ocrConfidence: 98.4,
    docUrl: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&q=80&w=600',
    status: 'PENDING_VALIDATION',
  },
];

export const OnboardingValidationScreen: React.FC = () => {
  const [candidates, setCandidates] = useState<PendingCandidate[]>(MOCK_CANDIDATES);
  const [selectedCandidate, setSelectedCandidate] = useState<PendingCandidate | null>(MOCK_CANDIDATES[0]);
  const [toast, setToast] = useState<string | null>(null);

  const handleApproveCandidate = (id: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'APPROVED' } : c))
    );
    setToast(`Admissão de ${selectedCandidate?.fullName} APROVADA e perfil ativado no sistema!`);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DA MESA DE VALIDAÇÃO */}
        <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <Search className="w-5 h-5 text-[#2563EB]" />
              </span>
              Mesa de Validação de Documentos do RH
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Conferência dos documentos enviados pelos candidatos e aprovação das admissões.
            </p>
          </div>
        </header>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs font-semibold shadow-sm flex justify-between">
            <span>{toast}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LISTA DE CANDIDATOS PENDENTES DE ADMISSÃO */}
          <div className="bg-white border border-slate-200 rounded p-4 space-y-3 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2">
              Fila de Admissões ({candidates.filter(c => c.status === 'PENDING_VALIDATION').length})
            </h2>

            {candidates.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCandidate(c)}
                className={`w-full text-left p-4 rounded border transition-all ${
                  selectedCandidate?.id === c.id
                    ? 'bg-blue-50/60 border-[#20a8d8] shadow-sm ring-1 ring-[#20a8d8]'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-slate-800 text-sm">{c.fullName}</h3>
                  <span className="text-[10px] font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    OCR {c.ocrConfidence}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{c.cargo}</p>
                <span className="inline-block mt-2 text-[11px] font-mono text-[#20a8d8] font-bold">
                  CPF: {c.cpf}
                </span>
              </button>
            ))}
          </div>

          {/* COMPARAÇÃO LADO A LADO */}
          {selectedCandidate && (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded p-6 shadow-sm space-y-6">
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-800">{selectedCandidate.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    Cargo: {selectedCandidate.cargo} • {selectedCandidate.departamento}
                  </p>
                </div>

                <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                  selectedCandidate.status === 'APPROVED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {selectedCandidate.status === 'APPROVED' ? 'Admissão Aprovada' : 'Aguardando Validação'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Lado Esquerdo: Imagem do Documento Lido */}
                <div className="space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                    Documento Enviado pelo Candidato
                  </span>
                  <div className="bg-slate-50 p-2 rounded border border-slate-200 h-64 flex items-center justify-center overflow-hidden">
                    <img
                      src={selectedCandidate.docUrl}
                      alt="Documento do Candidato"
                      className="w-full h-full object-cover rounded"
                    />
                  </div>
                </div>

                {/* Lado Direito: Dados Extraídos pelo OCR */}
                <div className="space-y-3 bg-slate-50 p-4 rounded border border-slate-200">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#20a8d8]">
                      Dados Extraídos via OCR
                    </span>
                    <span className="text-[11px] font-mono text-emerald-700 font-bold">
                      Confiança: {selectedCandidate.ocrConfidence}%
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-500 block">Nome Completo:</span>
                      <span className="font-bold text-slate-800 text-sm">{selectedCandidate.fullName}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">CPF:</span>
                      <span className="font-mono font-bold text-[#20a8d8]">{selectedCandidate.cpf}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">Data de Nascimento:</span>
                      <span className="font-mono text-slate-800">{selectedCandidate.birthDate}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">Número do RG:</span>
                      <span className="font-mono text-slate-800">{selectedCandidate.rgNumber}</span>
                    </div>

                    <div>
                      <span className="text-slate-500 block">Filiação / Nome da Mãe:</span>
                      <span className="text-slate-800">{selectedCandidate.motherName}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Botões de Ação do RH */}
              {selectedCandidate.status === 'PENDING_VALIDATION' && (
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                  <button
                    onClick={() => handleApproveCandidate(selectedCandidate.id)}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    <span>Confirmar Dados e Aprovar Admissão</span>
                  </button>
                </div>
              )}

            </div>
          )}

        </div>

      </div>
    </div>
  );
};

export default OnboardingValidationScreen;
