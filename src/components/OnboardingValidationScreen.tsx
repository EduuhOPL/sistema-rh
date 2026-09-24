import React, { useEffect, useState } from 'react';
import { FileImage } from 'lucide-react';
import { PageHeader, Card, Badge, HoldToConfirm, Modal } from './ui';
import { useOnboardingValidationData, PendingCandidate, DismissedPerson } from './onboarding-validation/useOnboardingValidationData';

export const OnboardingValidationScreen: React.FC = () => {
  const { candidates, loading, approveCandidate, dismissed, reactivatePerson, viewCandidateDocument } = useOnboardingValidationData();
  const [tab, setTab] = useState<'PENDING' | 'DISMISSED'>('PENDING');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [linkInfo, setLinkInfo] = useState<{ title: string; email: string; link: string } | null>(null);

  const copyLink = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast('Link copiado.');
      setTimeout(() => setToast(null), 3000);
    } catch {
      setToast('Não foi possível copiar automaticamente — selecione e copie manualmente.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  useEffect(() => {
    if (!selectedCandidateId && candidates.length > 0) {
      setSelectedCandidateId(candidates[0].id);
    }
  }, [candidates, selectedCandidateId]);

  const selectedCandidate = candidates.find((c) => c.id === selectedCandidateId) || null;

  const handleViewDocument = async (documentPath: string) => {
    try {
      const signedUrl = await viewCandidateDocument(documentPath);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível abrir o documento.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleReactivate = async (person: DismissedPerson) => {
    try {
      const { accessLink, email } = await reactivatePerson(person.id);
      setToast(`Acesso de ${person.fullName} reativado.`);
      setTimeout(() => setToast(null), 4000);
      if (accessLink) setLinkInfo({ title: `Acesso de "${person.fullName}" reativado`, email, link: accessLink });
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível reativar o colaborador.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleApproveCandidate = async (candidate: PendingCandidate) => {
    try {
      const { accessLink, email } = await approveCandidate(candidate.id);
      setToast(`Admissão de ${candidate.fullName} aprovada e login liberado!`);
      setTimeout(() => setToast(null), 4000);
      setSelectedCandidateId(null);
      if (accessLink) setLinkInfo({ title: `Admissão de "${candidate.fullName}" aprovada`, email, link: accessLink });
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível aprovar a admissão.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="Mesa de Validação de Documentos do RH"
        subtitle="Conferência dos dados enviados pelos candidatos e aprovação das admissões"
        badge={<Badge variant="info" size="sm">OCR & Admissão Digital</Badge>}
      />

      {toast && (
        <div className="p-4 bg-ok-soft border border-ok/20 text-ok rounded-xl text-xs font-semibold shadow-sm flex justify-between">
          <span>{toast}</span>
          <button onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      <div className="flex gap-2 border-b border-line">
        {([['PENDING', `Fila de admissões (${candidates.length})`], ['DISMISSED', `Desligados (${dismissed.length})`]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'true' : undefined}
            className={`px-4 py-2 text-xs font-bold -mb-px border-b-2 ${tab === id ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'DISMISSED' ? (
        dismissed.length === 0 ? (
          <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
            <p className="text-sm font-bold text-ink">Nenhum colaborador desligado.</p>
            <p className="text-xs text-ink-muted mt-1">Quem for removido do organograma perde o acesso e aparece aqui.</p>
          </div>
        ) : (
          <Card className="p-4 space-y-2">
            {dismissed.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-line bg-app-surface">
                <div>
                  <h3 className="font-bold text-ink text-xs">{d.fullName}</h3>
                  <p className="text-[11px] text-ink-muted">
                    {d.cargo}{d.departamento ? ` • ${d.departamento}` : ''} • desligado em {new Date(d.deactivatedAt).toLocaleDateString('pt-BR')}
                    {d.deactivatedByName ? ` por ${d.deactivatedByName}` : ''}
                  </p>
                </div>
                <HoldToConfirm
                  variant="success"
                  size="sm"
                  label="Reativar acesso"
                  confirmingLabel="Reativando..."
                  doneLabel="Reativado!"
                  onConfirm={() => handleReactivate(d)}
                />
              </div>
            ))}
          </Card>
        )
      ) : loading ? (
        <p className="text-xs text-ink-muted text-center py-12">Carregando...</p>
      ) : candidates.length === 0 ? (
        <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
          <p className="text-sm font-bold text-ink">Nenhuma admissão pendente de validação.</p>
          <p className="text-xs text-ink-muted mt-1">Novas admissões enviadas em "Admissão Digital OCR" aparecem aqui.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted px-2">
              Fila de Admissões ({candidates.length})
            </h2>

            {candidates.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCandidateId(c.id)}
                className={`w-full text-left p-4 rounded-xl border transition-all ${
                  selectedCandidateId === c.id
                    ? 'bg-accent-soft border-accent shadow-sm ring-1 ring-accent'
                    : 'bg-app-surface border-line hover:bg-app-raised'
                }`}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-ink text-xs">{c.fullName}</h3>
                </div>
                <p className="text-[11px] text-ink-muted mt-0.5">{c.cargo}</p>
                <span className="inline-block mt-2 text-[11px] font-mono text-accent font-bold tabular-nums">CPF: {c.cpf}</span>
              </button>
            ))}
          </Card>

          {selectedCandidate && (
            <Card className="lg:col-span-2 p-6 space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-line">
                <div>
                  <h2 className="text-sm font-bold text-ink">{selectedCandidate.fullName}</h2>
                  <p className="text-xs text-ink-muted">
                    Cargo: {selectedCandidate.cargo} • {selectedCandidate.departamento}
                  </p>
                </div>
                <Badge variant="warning" size="sm">Aguardando Validação</Badge>
              </div>

              <div className="space-y-3 bg-app-raised p-4 rounded-xl border border-line">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-accent">
                    Dados Cadastrais Enviados na Admissão
                  </span>
                  {selectedCandidate.documentPath && (
                    <button
                      onClick={() => handleViewDocument(selectedCandidate.documentPath!)}
                      className="text-[11px] font-bold text-accent hover:text-accent-hover flex items-center gap-1.5"
                    >
                      <FileImage className="w-3.5 h-3.5" />
                      <span>Ver Foto da CNH Enviada</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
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
                    <span className="font-mono text-ink tabular-nums">
                      {selectedCandidate.birthDate || 'Não informado'}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-muted block">Número do RG:</span>
                    <span className="font-mono text-ink tabular-nums">{selectedCandidate.rgNumber || 'Não informado'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-ink-muted block">Filiação / Nome da Mãe:</span>
                    <span className="text-ink">{selectedCandidate.motherName || 'Não informado'}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-ink-muted block">Enviado em:</span>
                    <span className="font-mono text-ink tabular-nums">
                      {new Date(selectedCandidate.submissionDate).toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-line flex justify-end gap-3">
                <HoldToConfirm
                  variant="success"
                  size="md"
                  label="Confirmar dados e aprovar admissão"
                  confirmingLabel="Aprovando admissão..."
                  doneLabel="Admissão aprovada!"
                  onConfirm={() => handleApproveCandidate(selectedCandidate)}
                />
              </div>
            </Card>
          )}
        </div>
      )}

      <Modal isOpen={!!linkInfo} onClose={() => setLinkInfo(null)} title={linkInfo?.title ?? ''}>
        {linkInfo && (
          <div className="space-y-3 text-xs">
            <p className="text-ink-muted">
              Envie este link para <strong>{linkInfo.email}</strong>. Ele abre a tela para o colaborador definir a própria senha
              (nenhuma senha passa por aqui). O link expira depois de usado.
            </p>
            <textarea
              readOnly
              rows={4}
              value={linkInfo.link}
              className="w-full rounded-xl border border-line bg-app-surface p-2.5 font-mono text-xs text-ink"
              onFocus={(e) => e.currentTarget.select()}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setLinkInfo(null)} className="px-4 py-2 rounded-xl text-xs font-semibold text-ink-muted hover:bg-app-raised">
                Fechar
              </button>
              <button onClick={() => copyLink(linkInfo.link)} className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover">
                Copiar link
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default OnboardingValidationScreen;
