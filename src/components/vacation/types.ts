export type VacationTab = 'MINHAS_FERIAS' | 'CALENDARIO_EQUIPE' | 'GESTAO_RISCOS';

export interface VacationRequest {
  id: string;
  employeeName: string;
  department: string;
  avatar: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  abonoPecuniario: boolean;
  advanceThirteenth: boolean;
  status: 'PENDENTE' | 'APROVADO' | 'EM_GOZO' | 'CONCLUIDO' | 'RECUSADO';
  requestedAt: string;
}

export interface EmployeeVacationRisk {
  id: string;
  employeeName: string;
  department: string;
  avatar: string;
  periodoAquisitivoInicio: string;
  periodoConcessivoFim: string;
  diasSaldo: number;
  riskStatus: 'NORMAL' | 'ALERTA' | 'VENCIDO_DOBRO';
}

export interface VacationRequestFormData {
  startDate: string;
  durationDays: number;
  abonoPecuniario: boolean;
  advanceThirteenth: boolean;
}
