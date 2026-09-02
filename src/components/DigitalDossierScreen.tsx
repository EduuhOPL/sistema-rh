import React, { useState, useMemo } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { FolderArchive, FileText, Check, PenTool, ShieldCheck, Upload } from 'lucide-react';
import { MotionContainer, MotionItem } from './ui/motion/MotionWrapper';
import { DigitalDocument, DocumentFolder, FOLDER_CONFIG } from './dossier/types';
import { useDigitalDossierData } from './dossier/useDigitalDossierData';

const UPLOADABLE_DOC_TYPES = ['RG', 'CPF', 'CNH', 'COMPROVANTE_RESIDENCIA', 'DIPLOMA', 'CONTRATO_TRABALHO', 'ATESTADO_MEDICO', 'OUTROS'];

const DOC_TYPE_LABELS: Record<string, string> = {
  RG: 'RG',
  CPF: 'CPF',
  CNH: 'CNH',
  COMPROVANTE_RESIDENCIA: 'Comprovante de Residência',
  DIPLOMA: 'Diploma',
  CONTRATO_TRABALHO: 'Contrato de Trabalho',
  ATESTADO_MEDICO: 'Atestado Médico',
  OUTROS: 'Outros',
};

export const DigitalDossierScreen: React.FC = () => {
  const { profile } = useAuth();
  const { documents, loading, signDocument, uploadDocument, viewDocument, canSeeAll, employees } = useDigitalDossierData();

  const [selectedFolder, setSelectedFolder] = useState<DocumentFolder | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [signingDoc, setSigningDoc] = useState<DigitalDocument | null>(null);
  const [isSigningLoading, setIsSigningLoading] = useState<boolean>(false);

  const [auditDoc, setAuditDoc] = useState<DigitalDocument | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadForm, setUploadForm] = useState<{ targetUserId: string; docType: string; title: string; file: File | null }>({
    targetUserId: profile?.id || '',
    docType: 'OUTROS',
    title: '',
    file: null,
  });

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchFolder = selectedFolder === 'ALL' || doc.folder === selectedFolder;
      const matchSearch =
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.docType.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFolder && matchSearch;
    });
  }, [documents, selectedFolder, searchQuery]);

  const expiringSoonCount = useMemo(() => {
    const today = new Date();
    return documents.filter((d) => {
      if (!d.expirationDate) return false;
      const expDate = new Date(d.expirationDate);
      const diffTime = expDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= 30;
    }).length;
  }, [documents]);

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.file || !uploadForm.targetUserId) return;

    setIsUploading(true);
    try {
      await uploadDocument({
        targetUserId: uploadForm.targetUserId,
        docType: uploadForm.docType,
        title: uploadForm.title || DOC_TYPE_LABELS[uploadForm.docType] || 'Documento',
        file: uploadForm.file,
      });
      setToast('Documento enviado com sucesso para o Prontuário Digital!');
      setTimeout(() => setToast(null), 4000);
      setUploadModalOpen(false);
      setUploadForm({ targetUserId: profile?.id || '', docType: 'OUTROS', title: '', file: null });
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível enviar o documento.');
      setTimeout(() => setToast(null), 4000);
    } finally {
      setIsUploading(false);
    }
  };

  const handleViewDocument = async (doc: DigitalDocument) => {
    try {
      await viewDocument(doc);
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível abrir o documento.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  const handleConfirmSignature = async () => {
    if (!signingDoc || !profile) return;
    setIsSigningLoading(true);

    try {
      await signDocument(signingDoc);
      setToast(`Documento "${signingDoc.title}" assinado eletronicamente com sucesso! Hash de auditoria gerado.`);
      setTimeout(() => setToast(null), 5000);
      setSigningDoc(null);
    } catch (err) {
      console.error('Erro ao assinar documento:', err);
    } finally {
      setIsSigningLoading(false);
    }
  };

  const getExpirationBadge = (expirationDate?: string | null) => {
    if (!expirationDate) return null;
    const today = new Date();
    const expDate = new Date(expirationDate);
    const diffTime = expDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      return { label: 'Vencido', color: 'text-crit bg-crit-soft border-crit/30' };
    }
    if (diffDays <= 30) {
      return { label: `Vence em ${diffDays} dias`, color: 'text-warn bg-warn-soft border-warn/30' };
    }
    return { label: `Válido até ${expDate.toLocaleDateString('pt-BR')}`, color: 'text-ok bg-ok-soft border-ok/30' };
  };

  return (
    <MotionContainer className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO PRONTUÁRIO */}
        <MotionItem>
          <header className="bg-app-surface border border-line rounded-lg p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-xl font-bold text-ink tracking-tight flex items-center gap-2.5">
                <span className="p-2 bg-app-raised text-accent rounded-md border border-line">
                  <FolderArchive className="w-5 h-5" />
                </span>
                Prontuário Digital & Dossiê do Colaborador
              </h1>
              <p className="text-xs text-ink-muted mt-1 font-normal">
                Gestão eletrônica de documentos admissionais, ASOs, termos e contratos com assinatura digital auditável.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {expiringSoonCount > 0 && (
                <div className="p-3 bg-warn-soft border border-warn/20 rounded-lg text-xs flex items-center gap-2.5 text-warn">
                  <span className="font-bold">Atenção RH:</span>
                  <span>{expiringSoonCount} documento(s) vencendo nos próximos 30 dias.</span>
                </div>
              )}
              <button
                onClick={() => setUploadModalOpen(true)}
                className="px-3.5 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Enviar Documento</span>
              </button>
            </div>
          </header>
        </MotionItem>

        {toast && (
          <MotionItem>
            <div className="p-4 bg-ok-soft border border-ok/20 text-ok-text rounded-lg text-xs font-semibold flex justify-between shadow-xs">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-ok flex-shrink-0" />
                <span>{toast}</span>
              </div>
              <button onClick={() => setToast(null)} className="text-ok hover:text-ok-text">✕</button>
            </div>
          </MotionItem>
        )}

        <MotionItem>
          <div className="bg-app-surface border border-line rounded-lg p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setSelectedFolder('ALL')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedFolder === 'ALL' ? 'bg-accent text-white shadow-xs' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
                }`}
              >
                Todos ({documents.length})
              </button>

              {(Object.keys(FOLDER_CONFIG) as DocumentFolder[]).map((f) => {
                const isSelected = selectedFolder === f;
                const count = documents.filter((d) => d.folder === f).length;

                return (
                  <button
                    key={f}
                    onClick={() => setSelectedFolder(f)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                      isSelected ? 'bg-accent text-white shadow-xs' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
                    }`}
                  >
                    <span>{FOLDER_CONFIG[f].label.split('(')[0]}</span>
                    <span className={`text-[10px] font-mono rounded-full px-1.5 ${isSelected ? 'bg-white/20 text-white' : 'bg-app-raised text-ink-muted'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="w-full md:w-64">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar documento ou tipo..."
                className="w-full bg-app-raised border border-line rounded-md px-3 py-1.5 text-xs text-ink placeholder-ink-faint focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        </MotionItem>

        <MotionItem>
          {loading ? (
            <p className="text-xs text-ink-muted text-center py-12">Carregando documentos...</p>
          ) : filteredDocuments.length === 0 ? (
            <div className="p-8 bg-app-surface border border-dashed border-line rounded-lg text-center">
              <p className="text-sm font-bold text-ink">Nenhum documento encontrado.</p>
              <p className="text-xs text-ink-muted mt-1">
                {documents.length === 0
                  ? 'Nenhum documento foi enviado para este dossiê ainda.'
                  : 'Ajuste a busca ou a pasta selecionada.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredDocuments.map((doc) => {
                const expInfo = getExpirationBadge(doc.expirationDate);

                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-app-surface border border-line rounded-lg shadow-xs hover:border-line-strong transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="p-2.5 bg-app-raised border border-line rounded-md text-ink-muted flex-shrink-0 mt-0.5">
                        <FileText className="w-5 h-5 text-accent" />
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-ink">{doc.title}</span>
                          {doc.isSigned && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-ok-soft text-ok border-ok/30 flex items-center gap-1 font-mono">
                              <Check className="w-3 h-3" /> Assinado
                            </span>
                          )}
                          {doc.requiresSignature && !doc.isSigned && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-warn-soft text-warn border-warn/30 font-mono">
                              Assinatura Pendente
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-ink-muted font-sans flex-wrap">
                          <span>Enviado em: <strong className="font-mono">{new Date(doc.uploadDate).toLocaleDateString('pt-BR')}</strong></span>
                          <span>•</span>
                          <span className="font-mono text-accent font-semibold">{doc.docType}</span>
                        </div>

                        {expInfo && (
                          <div className="pt-0.5">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border font-mono ${expInfo.color}`}>
                              {expInfo.label}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                      <button
                        onClick={() => handleViewDocument(doc)}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold text-ink-muted hover:text-ink hover:bg-app-raised border border-line transition-colors"
                      >
                        Visualizar
                      </button>

                      {doc.requiresSignature && !doc.isSigned && (
                        <button
                          onClick={() => setSigningDoc(doc)}
                          className="px-3.5 py-1.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors flex items-center gap-1.5"
                        >
                          <PenTool className="w-3.5 h-3.5" />
                          <span>Assinar Eletronicamente</span>
                        </button>
                      )}

                      {doc.isSigned && (
                        <button
                          onClick={() => setAuditDoc(doc)}
                          className="px-3 py-1.5 rounded-md text-xs font-bold text-ok bg-ok-soft border border-ok/30 hover:bg-ok/20 transition-colors flex items-center gap-1.5 font-mono"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-ok" />
                          <span>Selo Auditoria</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </MotionItem>

        {/* MODAL DE ENVIO DE DOCUMENTO */}
        <AnimatePresence>
          {uploadModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <m.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2 }}
                className="bg-app-surface border border-line w-full max-w-lg rounded-lg shadow-lg overflow-hidden p-6 space-y-4 text-ink"
              >
                <div className="flex justify-between items-center pb-3 border-b border-line">
                  <h3 className="text-base font-bold text-ink flex items-center gap-2">
                    <Upload className="w-4 h-4 text-accent" />
                    <span>Enviar Documento ao Prontuário</span>
                  </h3>
                  <button onClick={() => setUploadModalOpen(false)} className="text-ink-faint hover:text-ink">✕</button>
                </div>

                <form onSubmit={handleUploadDocument} className="space-y-3 text-xs">
                  {canSeeAll && (
                    <div>
                      <label className="block text-xs font-bold text-ink-muted mb-1">Colaborador *</label>
                      <select
                        required
                        value={uploadForm.targetUserId}
                        onChange={(e) => setUploadForm({ ...uploadForm, targetUserId: e.target.value })}
                        className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                      >
                        <option value="">Selecione...</option>
                        {employees.map((emp) => (
                          <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Tipo de Documento *</label>
                    <select
                      value={uploadForm.docType}
                      onChange={(e) => setUploadForm({ ...uploadForm, docType: e.target.value })}
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                    >
                      {UPLOADABLE_DOC_TYPES.map((type) => (
                        <option key={type} value={type}>{DOC_TYPE_LABELS[type]}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Título</label>
                    <input
                      type="text"
                      value={uploadForm.title}
                      onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                      placeholder={DOC_TYPE_LABELS[uploadForm.docType]}
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Arquivo *</label>
                    <input
                      type="file"
                      required
                      onChange={(e) => setUploadForm({ ...uploadForm, file: e.target.files?.[0] || null })}
                      className="w-full text-xs text-ink-muted file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-app-raised file:text-ink hover:file:bg-app-sunk"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-line">
                    <button type="button" onClick={() => setUploadModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-app-raised rounded-md">
                      Cancelar
                    </button>
                    <button type="submit" disabled={isUploading || !uploadForm.targetUserId} className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors disabled:opacity-60">
                      {isUploading ? 'Enviando...' : 'Enviar Documento'}
                    </button>
                  </div>
                </form>
              </m.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL DE ASSINATURA ELETRÔNICA */}
        <AnimatePresence>
          {signingDoc && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <m.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2 }}
                className="bg-app-surface border border-line w-full max-w-lg rounded-lg shadow-lg overflow-hidden p-6 space-y-4 text-ink"
              >
                <div className="flex justify-between items-center pb-3 border-b border-line">
                  <h3 className="text-base font-bold text-ink flex items-center gap-2">
                    <PenTool className="w-4 h-4 text-accent" />
                    <span>Assinatura Eletrônica de Documento</span>
                  </h3>
                  <button onClick={() => setSigningDoc(null)} className="text-ink-faint hover:text-ink">✕</button>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="bg-app-raised p-3 rounded-lg border border-line space-y-1">
                    <span className="text-ink-muted block font-sans">Documento Selecionado:</span>
                    <p className="font-bold text-ink text-sm font-sans">{signingDoc.title}</p>
                  </div>

                  <div className="bg-accent-soft border border-accent/20 p-3.5 rounded-lg text-ink space-y-1">
                    <p className="font-bold uppercase tracking-wider text-accent text-[11px]">
                      Termo de Aceite e Validade Jurídica (MP 2.200-2/2001)
                    </p>
                    <p className="leading-relaxed text-ink-muted text-xs font-normal">
                      Ao clicar em "Confirmar Assinatura", declaro que li e concordo com o conteúdo do documento. O sistema registrará meu identificador, navegador e data/hora para fins de auditoria jurídica.
                    </p>
                  </div>

                  <div className="bg-app-raised p-3 rounded-lg border border-line text-[11px] font-mono text-ink-muted space-y-1">
                    <div>Assinante: <strong className="text-ink">{profile?.fullName}</strong></div>
                    <div>Timestamp: <strong className="text-ink">{new Date().toLocaleString('pt-BR')}</strong></div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-line">
                  <button
                    onClick={() => setSigningDoc(null)}
                    className="px-4 py-2 rounded-md text-xs font-semibold text-ink-muted hover:bg-app-raised"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleConfirmSignature}
                    disabled={isSigningLoading}
                    className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs flex items-center gap-2"
                  >
                    {isSigningLoading ? 'Gerando Assinatura...' : 'Confirmar Assinatura'}
                  </button>
                </div>
              </m.div>
            </div>
          )}
        </AnimatePresence>

        {/* MODAL DE DETALHES DE AUDITORIA */}
        <AnimatePresence>
          {auditDoc && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <m.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2 }}
                className="bg-app-surface border border-line w-full max-w-lg rounded-lg p-6 shadow-lg space-y-4 text-ink"
              >
                <div className="flex justify-between items-center pb-3 border-b border-line">
                  <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-ok" />
                    <span>Selo de Auditoria da Assinatura Eletrônica</span>
                  </h3>
                  <button onClick={() => setAuditDoc(null)} className="text-ink-faint hover:text-ink">✕</button>
                </div>

                <div className="bg-app-raised p-4 rounded-lg border border-line space-y-3 font-mono text-xs text-ink-muted">
                  <div>
                    <span className="text-ink-faint block text-[10px]">DOCUMENTO:</span>
                    <span className="text-ink font-bold">{auditDoc.title}</span>
                  </div>

                  <div>
                    <span className="text-ink-faint block text-[10px]">ASSINADO EM:</span>
                    <span className="text-ok font-bold">{new Date(auditDoc.signedAt || '').toLocaleString('pt-BR')}</span>
                  </div>

                  <div>
                    <span className="text-ink-faint block text-[10px]">HASH DE INTEGRIDADE (SHA-256):</span>
                    <span className="text-accent font-bold break-all text-[11px]">{auditDoc.signatureHash}</span>
                  </div>
                </div>

                <button
                  onClick={() => setAuditDoc(null)}
                  className="w-full py-2 bg-app-raised hover:bg-app-sunk border border-line rounded-md text-xs font-bold text-ink transition-colors"
                >
                  Fechar Auditoria
                </button>
              </m.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </MotionContainer>
  );
};

export default DigitalDossierScreen;
