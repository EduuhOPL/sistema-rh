import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { FolderArchive, FileText, Check, PenTool, ShieldCheck } from 'lucide-react';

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
  ADMISSIONAIS: { label: 'Admissionais (RG, CPF, CTPS)', icon: '', color: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10' },
  ATESTADOS: { label: 'Atestados Médicos & ASO', icon: '', color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' },
  EPIS: { label: 'Equipamentos (EPIs & Termos)', icon: '', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  CONTRATOS: { label: 'Contratos & Aditivos', icon: '', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
  HOLERITES: { label: 'Holerites & Contracheques', icon: '', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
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
    title: 'Termo de Entrega e Responsabilidade de EPI (Notebook e Fone)',
    docType: 'TERMO_EPI',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2026-08-01',
    requiresSignature: true,
    isSigned: false, // Pendente de Assinatura Eletrônica pelo colaborador
    status: 'PENDENTE',
  },
  {
    id: 'doc-103',
    userId: 'usr-101',
    folder: 'HOLERITES',
    title: 'Holerite Mensal - Julho / 2026',
    docType: 'HOLERITE',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2026-08-05',
    requiresSignature: true,
    isSigned: true,
    signedAt: '2026-08-05T14:32:00Z',
    signedIp: '189.120.45.102',
    signedUserAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/127.0.0.0',
    signatureHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    status: 'VALIDADO',
  },
  {
    id: 'doc-104',
    userId: 'usr-101',
    folder: 'ADMISSIONAIS',
    title: 'Carteira Nacional de Habilitação (CNH)',
    docType: 'CNH',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2023-01-15',
    expirationDate: '2026-07-20', // VENCIDO!
    requiresSignature: false,
    isSigned: false,
    status: 'VALIDADO',
  },
  {
    id: 'doc-105',
    userId: 'usr-101',
    folder: 'CONTRATOS',
    title: 'Contrato de Trabalho em Regime CLT',
    docType: 'CONTRATO_TRABALHO',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    uploadDate: '2023-01-15',
    requiresSignature: true,
    isSigned: true,
    signedAt: '2023-01-15T10:00:00Z',
    signedIp: '200.150.10.5',
    signedUserAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)',
    signatureHash: '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    status: 'VALIDADO',
  },
];

export const DigitalDossierScreen: React.FC = () => {
  const { profile } = useAuth();
  
  // ----------------------------------------------------------------------------
  // ESTADOS
  // ----------------------------------------------------------------------------
  const [documents, setDocuments] = useState<DigitalDocument[]>(MOCK_DOCUMENTS);
  const [activeFolder, setActiveFolder] = useState<DocumentFolder | 'ALL'>('ALL');
  const [signingDoc, setSigningDoc] = useState<DigitalDocument | null>(null);
  const [isSigningLoading, setIsSigningLoading] = useState<boolean>(false);

  // Modal de Detalhes da Auditoria de Assinatura
  const [auditDoc, setAuditDoc] = useState<DigitalDocument | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // ----------------------------------------------------------------------------
  // CÁLCULO DE STATUS DE VENCIMENTO DOS DOCUMENTOS
  // ----------------------------------------------------------------------------
  const getExpirationStatus = (expirationDate?: string | null) => {
    if (!expirationDate) return null;

    const todayObj = new Date();
    const expObj = new Date(expirationDate);
    const diffTime = expObj.getTime() - todayObj.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { status: 'EXPIRED', label: `VENCIDO (${Math.abs(diffDays)} dias atrás)`, color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    } else if (diffDays <= 30) {
      return { status: 'EXPIRING_SOON', label: `Vencendo em ${diffDays} dias`, color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' };
    }
    return { status: 'VALID', label: `Válido até ${expObj.toLocaleDateString('pt-BR')}`, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
  };

  // ----------------------------------------------------------------------------
  // FLUXO DE ASSINATURA ELETRÔNICA COM EVIDÊNCIAS JURÍDICAS E AUDITORIA
  // ----------------------------------------------------------------------------
  const handleConfirmSignature = async () => {
    if (!signingDoc || !profile) return;
    setIsSigningLoading(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const nowISO = new Date().toISOString();
      const userAgent = navigator.userAgent;
      const mockIp = '189.120.45.102'; // IP real obtido via API / WebRTC

      // Geração do Hash SHA-256 de Validade Jurídica da Assinatura
      const payloadToHash = `${signingDoc.id}|${profile.id}|${nowISO}|${mockIp}|${userAgent}`;
      
      // Hash simples determinístico para demonstração
      let hash = '';
      for (let i = 0; i < payloadToHash.length; i++) {
        hash += payloadToHash.charCodeAt(i).toString(16);
      }
      const finalHash = `sha256-${hash.substring(0, 48)}`;

      setDocuments((prev) =>
        prev.map((doc) => {
          if (doc.id === signingDoc.id) {
            return {
              ...doc,
              isSigned: true,
              signedAt: nowISO,
              signedIp: mockIp,
              signedUserAgent: userAgent,
              signatureHash: finalHash,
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
      console.error('Erro ao assinar:', err);
    } finally {
      setIsSigningLoading(false);
    }
  };

  // ----------------------------------------------------------------------------
  // FILTRAGEM POR PASTAS
  // ----------------------------------------------------------------------------
  const filteredDocuments = useMemo(() => {
    if (activeFolder === 'ALL') return documents;
    return documents.filter((d) => d.folder === activeFolder);
  }, [documents, activeFolder]);

  // Contadores de Alerta
  const metrics = useMemo(() => {
    let expiredCount = 0;
    let expiringSoonCount = 0;
    let pendingSignatureCount = 0;

    documents.forEach((doc) => {
      if (doc.requiresSignature && !doc.isSigned) pendingSignatureCount++;
      const exp = getExpirationStatus(doc.expirationDate);
      if (exp?.status === 'EXPIRED') expiredCount++;
      if (exp?.status === 'EXPIRING_SOON') expiringSoonCount++;
    });

    return { expiredCount, expiringSoonCount, pendingSignatureCount, total: documents.length };
  }, [documents]);

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO PRONTUÁRIO DIGITAL */}
        <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <FolderArchive className="w-5 h-5 text-[#2563EB]" />
              </span>
              Prontuário Digital & Assinatura Eletrônica
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Ficha documental do colaborador com alertas de validade e validade jurídica.
            </p>
          </div>

          {/* Alert Badges */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            {metrics.pendingSignatureCount > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse" />
                {metrics.pendingSignatureCount} para Assinar
              </div>
            )}

            {metrics.expiredCount > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {metrics.expiredCount} Vencido(s)
              </div>
            )}

            {metrics.expiringSoonCount > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {metrics.expiringSoonCount} Vencendo
              </div>
            )}
          </div>
        </header>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex justify-between shadow-sm">
            <span>{toast}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        )}

        {/* SELETOR DE PASTAS DO PRONTUÁRIO */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <button
            onClick={() => setActiveFolder('ALL')}
            className={`p-3 rounded-xl border text-center transition-all font-bold text-xs flex flex-col items-center justify-center gap-1.5 ${
              activeFolder === 'ALL'
                ? 'bg-[#2563EB] text-white border-transparent shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <FolderArchive className="w-5 h-5 text-current" />
            <span>Todas as Pastas ({documents.length})</span>
          </button>

          {(Object.keys(FOLDER_CONFIG) as DocumentFolder[]).map((folderKey) => {
            const folder = FOLDER_CONFIG[folderKey];
            const count = documents.filter((d) => d.folder === folderKey).length;

            return (
              <button
                key={folderKey}
                onClick={() => setActiveFolder(folderKey)}
                className={`p-3 rounded-xl border text-center transition-all font-bold text-xs flex flex-col items-center justify-center gap-1.5 ${
                  activeFolder === folderKey
                    ? 'bg-[#2563EB] text-white border-transparent shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <FileText className="w-5 h-5 text-current" />
                <span className="truncate w-full">{folder.label.split(' ')[0]} ({count})</span>
              </button>
            );
          })}
        </div>

        {/* LISTAGEM DE DOCUMENTOS */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              {activeFolder === 'ALL' ? 'Todos os Documentos do Colaborador' : FOLDER_CONFIG[activeFolder].label}
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              {filteredDocuments.length} arquivo(s) listado(s)
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredDocuments.map((doc) => {
              const expInfo = getExpirationStatus(doc.expirationDate);

              return (
                <div
                  key={doc.id}
                  className="p-4 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-slate-600">
                      <FileText className="w-5 h-5 text-slate-600" />
                    </span>

                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        {doc.title}
                        {doc.isSigned && (
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Assinado Digitalmente</span>
                          </span>
                        )}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Enviado em: {doc.uploadDate}</span>
                        <span>•</span>
                        <span className="font-mono text-[#2563EB] font-bold">{doc.docType}</span>
                      </div>

                      {/* Alerta Visual de Vencimento */}
                      {expInfo && (
                        <div className="pt-0.5">
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-200">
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
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors"
                    >
                      Visualizar
                    </a>

                    {doc.requiresSignature && !doc.isSigned && (
                      <button
                        onClick={() => setSigningDoc(doc)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm transition-all flex items-center gap-1.5"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Assinar Eletronicamente</span>
                      </button>
                    )}

                    {doc.isSigned && (
                      <button
                        onClick={() => setAuditDoc(doc)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Selo Auditoria</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* MODAL DE ASSINATURA ELETRÔNICA */}
        {signingDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
              
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-indigo-600" />
                  <span>Assinatura Eletrônica de Documento</span>
                </h3>
                <button onClick={() => setSigningDoc(null)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                  <span className="text-slate-500 block">Documento Selecionado:</span>
                  <p className="font-bold text-slate-800 text-sm">{signingDoc.title}</p>
                </div>

                <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-blue-900 space-y-1">
                  <p className="font-bold uppercase tracking-wider text-blue-900">
                    Termo de Aceite e Validade Jurídica (MP 2.200-2/2001)
                  </p>
                  <p className="leading-relaxed text-slate-700">
                    Ao clicar em "Confirmar Assinatura", declaro que li e concordo com o conteúdo do documento. O sistema coletará meu endereço IP, data/hora e identificador para fins de auditoria jurídica.
                  </p>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] font-mono text-slate-600 space-y-1">
                  <div>Assinante: <strong className="text-slate-800">{profile?.fullName}</strong></div>
                  <div>Endereço IP: <strong className="text-[#2563EB]">189.120.45.102</strong></div>
                  <div>Timestamp: <strong className="text-slate-800">{new Date().toLocaleString('pt-BR')}</strong></div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setSigningDoc(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmSignature}
                  disabled={isSigningLoading}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm flex items-center gap-2"
                >
                  {isSigningLoading ? 'Gerando Assinatura...' : 'Confirmar Assinatura'}
                </button>
              </div>

            </div>
          </div>
        )}

        {/* MODAL DE DETALHES DE AUDITORIA */}
        {auditDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-lg rounded-xl p-6 shadow-lg space-y-4 text-slate-800">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Selo de Auditoria da Assinatura Eletrônica</span>
                </h3>
                <button onClick={() => setAuditDoc(null)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-3 font-mono text-xs text-slate-700">
                <div>
                  <span className="text-slate-500 block text-[10px]">DOCUMENTO:</span>
                  <span className="text-slate-800 font-bold">{auditDoc.title}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px]">ASSINADO EM:</span>
                  <span className="text-emerald-700 font-bold">{new Date(auditDoc.signedAt || '').toLocaleString('pt-BR')}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px]">ENDEREÇO IP:</span>
                  <span className="text-slate-800">{auditDoc.signedIp}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px]">HASH DE INTEGRIDADE (SHA-256):</span>
                  <span className="text-[#20a8d8] font-bold break-all text-[11px]">{auditDoc.signatureHash}</span>
                </div>
              </div>

              <button
                onClick={() => setAuditDoc(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-xs font-bold text-slate-700 transition-colors"
              >
                Fechar Auditoria
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default DigitalDossierScreen;
