export type SettingsTab = 'EMPRESA' | 'POLITICAS_PONTO' | 'PERMISSOES' | 'AUTOMACOES' | 'INTEGRACOES' | 'ACESSIBILIDADE';

export interface Filial {
  id: string;
  nome: string;
  cnpj: string;
  cidade: string;
}

export interface CompanyFormData {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  inscricaoEstadual: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  filiais: Filial[];
}

export interface PontoPolicyFormData {
  requireGps: boolean;
  requireFacialRecognition: boolean;
  allowOfflineClockIn: boolean;
  toleranceMinutes: number;
  bancoHorasRule: string;
  overtimeLimitDaily: number;
  automaticallyApproveOnTime: boolean;
}

export interface AutomationsFormData {
  alertManagerOvertime: boolean;
  alertUnjustifiedAbsence: boolean;
  sendDailyReportEmail: boolean;
  notifyMedicalCertificateExpiration: boolean;
}
