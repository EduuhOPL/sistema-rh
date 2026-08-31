import React, { useState, useMemo } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { FolderArchive, FileText, Check, PenTool, ShieldCheck } from 'lucide-react';
import { MotionContainer, MotionItem } from './ui/motion/MotionWrapper';

// ==============================================================================
// TIPOS E INTERFACES DO PRONTUÁRIO DIGITAL E ASSINATURA ELETRÔNICA
// ==============================================================================

export type DocumentFolder =
  | 'ADMISSIONAIS'
  | 'ATESTADOS'
  | 'EPIS'
  | 'CONTRATOS'
  | 'HOLERITES';

export interface DigitalDocument {
  id: string;
  userId: string;
  folder: DocumentFolder;
  title: string;
  docType: string;
  fileUrl: string;
  uploadDate: string;           // YYYY-MM-DD
  expirationDate?: string | null;// YYYY-MM-DD (Validade do documento ex: ASO, CNH)
  requiresSignature: boolean;
  isSigned: boolean;
  signedAt?: string | null;      // ISO String
  signedIp?: string | null;
  signedUserAgent?: string | null;
  signatureHash?: string | null; // Hash SHA-256 da assinatura para auditoria
  status: 'PENDENTE' | 'VALIDADO' | 'REJEITADO';
}

const FOLDER_CONFIG: Record<DocumentFolder, { label: string; icon: string; color: string }> = {
  ADMISSIONAIS: { label: 'Admissionais (RG, CPF, CTPS)', icon: '', color: 'text-accent border-accent/30 bg-accent-soft' },
  ATESTADOS: { label: 'Atestados Médicos & ASO', icon: '', color: 'text-crit border-crit/30 bg-crit-soft' },
  EPIS: { label: 'Equipamentos (EPIs & Termos)', icon: '', color: 'text-warn border-warn/30 bg-warn-soft' },
  CONTRATOS: { label: 'Contratos & Aditivos', icon: '', color: 'text-accent border-accent/30 bg-accent-soft' },
  HOLERITES: { label: 'Holerites & Contracheques', icon: '', color: 'text-ok border-ok/30 bg-ok-soft' },
};

// Mock de Documentos do Prontuário Digital
const MOCK_DOCUMENTS: DigitalDocument[] = [
  {
    id: 'doc-101',
    userId: 'usr-101',
    folder: 'ATESTADOS',
    title: 'ASO - Atestado de Saúde Ocupacional Periódico',
    docType: 'ATESTADO_MEDICO',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2025-09-01',
    expirationDate: '2026-09-01', // Vencendo em breve (~20 dias)
    requiresSignature: false,
    isSigned: false,
    status: 'VALIDADO',
  },
  {
    id: 'doc-102',
    userId: 'usr-101',
    folder: 'EPIS',
    title: 'Termo de Entrega de Equipamentos & Notebook Dell XPS',
    docType: 'TERMO_EPI',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2026-08-10',
    requiresSignature: true,
    isSigned: false,
    status: 'PENDENTE',
  },
  {
    id: 'doc-103',
    userId: 'usr-101',
    folder: 'CONTRATOS',
    title: 'Contrato de Trabalho Individual (CLT) & Acordo Teletrabalho',
    docType: 'CONTRATO_TRABALHO',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2026-01-15',
    requiresSignature: true,
    isSigned: true,
    signedAt: '2026-01-15T10:30:00Z',
    signedIp: '189.120.45.102',
    signedUserAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0',
    signatureHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    status: 'VALIDADO',
  },
  {
    id: 'doc-104',
    userId: 'usr-101',
    folder: 'ADMISSIONAIS',
    title: 'Comprovante de Residência & Dados Bancários',
    docType: 'DOCUMENTO_PESSOAL',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2026-01-10',
    requiresSignature: false,
    isSigned: false,
    status: 'VALIDADO',
  },
];

export const DigitalDossierScreen: React.FC = () => {
  const { profile } = useAuth();
  const [documents, setDocuments] = useState<DigitalDocument[]>(MOCK_DOCUMENTS);
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolder | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal de Assinatura Eletrônica
  const [signingDoc, setSigningDoc] = useState<DigitalDocument | null>(null);
  const [isSigningLoading, setIsSigningLoading] = useState<boolean>(false);

  // Modal de Auditoria e Validade Jurídica
  const [auditDoc, setAuditDoc] = useState<DigitalDocument | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Filtros de Documentos
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchFolder = selectedFolder === 'ALL' || doc.folder === selectedFolder;
      const matchSearch =
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.docType.toLowerCase().includes(searchQuery.toLowerCase());
      return matchFolder && matchSearch;
    });
  }, [documents, selectedFolder, searchQuery]);

  // Alerta de Documentos Vencendo em Breve (< 30 dias)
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

  // Assinatura Eletrônica de Documento
  const handleConfirmSignature = async () => {
    if (!signingDoc || !profile) return;
    setIsSigningLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 800));

      const nowISO = new Date().toISOString();
      const mockIp = '189.120.45.102';
      const userAgent = navigator.userAgent;

      const payloadToHash = `${signingDoc.id}|${profile.id}|${nowISO}|${mockIp}|${userAgent}`;
      const msgBuffer = new TextEncoder().encode(payloadToHash);
      const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      setDocuments((prev) =>
        prev.map((doc) => {
          if (doc.id === signingDoc.id) {
            return {
              ...doc,
              isSigned: true,
              signedAt: nowISO,
              signedIp: mockIp,
              signedUserAgent: userAgent,
              signatureHash: hashHex,
              status: 'VALIDADO',
            };
          }
          return doc;
        })
      );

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
                Gestão eletrônica de documentos admissionais, ASOs, termos de EPIs com assinatura digital auditável.
              </p>
            </div>

            {expiringSoonCount > 0 && (
              <div className="p-3 bg-warn-soft border border-warn/20 rounded-lg text-xs flex items-center gap-2.5 text-warn">
                <span className="font-bold">Atenção RH:</span>
                <span>{expiringSoonCount} documento(s) vencendo nos próximos 30 dias.</span>
              </div>
            )}
          </header>
        </MotionItem>

        {/* TOAST DE FEEDBACK */}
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

        {/* SELETOR DE PASTAS & BUSCA */}
        <MotionItem>
          <div className="bg-app-surface border border-line rounded-lg p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            
            {/* Abas das Pastas */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setSelectedFolder('ALL')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedFolder === 'ALL'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-ink-muted hover:bg-app-raised hover:text-ink'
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
                      isSelected
                        ? 'bg-accent text-white shadow-xs'
                        : 'text-ink-muted hover:bg-app-raised hover:text-ink'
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

            {/* Campo de Busca */}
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

        {/* LISTA DE DOCUMENTOS DO PRONTUÁRIO */}
        <MotionItem>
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

                      {/* Alerta Visual de Vencimento */}
                      {expInfo && (
                        <div className="pt-0.5">
                          <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border font-mono ${expInfo.color}`}>
                            {expInfo.label}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AÇÕES & ASSINATURA ELETRÔNICA */}
                  <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-ink-muted hover:text-ink hover:bg-app-raised border border-line transition-colors"
                    >
                      Visualizar
                    </a>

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
        </MotionItem>

        {/* MODAL DE ASSINATURA ELETRÔNICA COM ANIMAÇÃO */}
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
                      Ao clicar em "Confirmar Assinatura", declaro que li e concordo com o conteúdo do documento. O sistema coletará meu endereço IP, data/hora e identificador para fins de auditoria jurídica.
                    </p>
                  </div>

                  <div className="bg-app-raised p-3 rounded-lg border border-line text-[11px] font-mono text-ink-muted space-y-1">
                    <div>Assinante: <strong className="text-ink">{profile?.fullName}</strong></div>
                    <div>Endereço IP: <strong className="text-accent">189.120.45.102</strong></div>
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

        {/* MODAL DE DETALHES DE AUDITORIA COM ANIMAÇÃO */}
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
                    <span className="text-ink-faint block text-[10px]">ENDEREÇO IP:</span>
                    <span className="text-ink">{auditDoc.signedIp}</span>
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
