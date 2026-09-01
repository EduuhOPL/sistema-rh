export type DocumentFolder = 'ADMISSIONAIS' | 'ATESTADOS' | 'CONTRATOS' | 'OUTROS';

export interface DigitalDocument {
  id: string;
  userId: string;
  folder: DocumentFolder;
  title: string;
  docType: string;
  fileUrl: string;
  uploadDate: string;
  expirationDate?: string | null;
  requiresSignature: boolean;
  isSigned: boolean;
  signedAt?: string | null;
  signedIp?: string | null;
  signedUserAgent?: string | null;
  signatureHash?: string | null;
  status: 'PENDENTE' | 'VALIDADO' | 'REJEITADO';
}

export const FOLDER_CONFIG: Record<DocumentFolder, { label: string }> = {
  ADMISSIONAIS: { label: 'Admissionais (RG, CPF, CTPS)' },
  ATESTADOS: { label: 'Atestados Médicos & ASO' },
  CONTRATOS: { label: 'Contratos & Aditivos' },
  OUTROS: { label: 'Outros Documentos' },
};
