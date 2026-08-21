import React, { useState } from 'react';
import { Search, Check } from 'lucide-react';
import { PageHeader, Card, Button, Badge, HoldToConfirm } from './ui';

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
    setToast(`Admissão de ${selectedCandidate?.fullName} aprovada e perfil ativado no sistema!`);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      {/* HEADER DA MESA DE VALIDAÇÃO */}
      <PageHeader
        title="Mesa de Validação de Documentos do RH"
        subtitle="Conferência dos documentos enviados pelos candidatos e aprovação das admissões"
        badge={<Badge variant="info" size="sm">OCR & Admissão Digital</Badge>}
      />

      {/* TOAST DE FEEDBACK */}
      {toast && (
        <div className="p-4 bg-ok-soft border border-ok/20 text-ok rounded-xl text-xs font-semibold shadow-sm flex justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* LISTA DE CANDIDATOS PENDENTES DE ADMISSÃO */}
        <Card className="p-4 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted px-2">
            Fila de Admissões ({candidates.filter(c => c.status === 'PENDING_VALIDATION').length})
          </h2>

          {candidates.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCandidate(c)}
              className={`w-full text-left p-4 rounded-xl border transition-all ${
                selectedCandidate?.id === c.id
                  ? 'bg-accent-soft border-accent shadow-sm ring-1 ring-accent'
                  : 'bg-app-surface border-line hover:bg-app-raised'
              }`}
            >
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-ink text-xs">{c.fullName}</h3>
                <span className="text-[10px] font-mono font-bold text-ok bg-ok-soft px-1.5 py-0.5 rounded border border-ok/20 tabular-nums">
                  OCR {c.ocrConfidence}%
                </span>
              </div>
              <p className="text-[11px] text-ink-muted mt-0.5">{c.cargo}</p>
              <span className="inline-block mt-2 text-[11px] font-mono text-accent font-bold tabular-nums">
                CPF: {c.cpf}
              </span>
            </button>
          ))}
        </Card>

        {/* COMPARAÇÃO LADO A LADO */}
        {selectedCandidate && (
          <Card className="lg:col-span-2 p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-line">
              <div>
                <h2 className="text-sm font-bold text-ink">{selectedCandidate.fullName}</h2>
                <p className="text-xs text-ink-muted">
                  Cargo: {selectedCandidate.cargo} • {selectedCandidate.departamento}
                </p>
              </div>

              <Badge
                variant={selectedCandidate.status === 'APPROVED' ? 'success' : 'warning'}
                size="sm"
              >
                {selectedCandidate.status === 'APPROVED' ? 'Admissão Aprovada' : 'Aguardando Validação'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Lado Esquerdo: Imagem do Documento Lido */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-muted block">
                  Documento Enviado pelo Candidato
                </span>
                <div className="bg-app-raised p-2 rounded-xl border border-line h-64 flex items-center justify-center overflow-hidden">
                  <img
                    src={selectedCandidate.docUrl}
                    alt="Documento do Candidato"
                    className="w-full h-full object-cover rounded"
                  />
                </div>
              </div>

              {/* Lado Direito: Dados Extraídos pelo OCR */}
              <div className="space-y-3 bg-app-raised p-4 rounded-xl border border-line">
                <div className="flex justify-between items-center pb-2 border-b border-line">
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">
                    Dados Extraídos via OCR
                  </span>
                  <span className="text-[11px] font-mono text-ok font-bold tabular-nums">
                    Confiança: {selectedCandidate.ocrConfidence}%
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-ink-muted block">Nome Completo:</span>
                    <span className="font-bold text-ink text-xs">{selectedCandidate.fullName}</span>
                  </div>

                  <div>
                    <span className="text-ink-muted block">CPF:</span>
                    <span className="font-mono font-bold text-accent tabular-nums">{selectedCandidate.cpf}</span>
                  </div>

                  <div>
                    <span className="text-ink-muted block">Data de Nascimento:</span>
                    <span className="font-mono text-ink tabular-nums">{selectedCandidate.birthDate}</span>
                  </div>

                  <div>
                    <span className="text-ink-muted block">Número do RG:</span>
                    <span className="font-mono text-ink tabular-nums">{selectedCandidate.rgNumber}</span>
                  </div>

                  <div>
                    <span className="text-ink-muted block">Filiação / Nome da Mãe:</span>
                    <span className="text-ink">{selectedCandidate.motherName}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Botões de Ação do RH */}
            {selectedCandidate.status === 'PENDING_VALIDATION' && (
              <div className="pt-4 border-t border-line flex justify-end gap-3">
                <HoldToConfirm
                  variant="success"
                  size="md"
                  label="Confirmar dados e aprovar admissão"
                  confirmingLabel="Aprovando admissão..."
                  doneLabel="Admissão aprovada!"
                  onConfirm={() => handleApproveCandidate(selectedCandidate.id)}
                />
              </div>
            )}
          </Card>
        )}

      </div>
    </div>
  );
};

export default OnboardingValidationScreen;
