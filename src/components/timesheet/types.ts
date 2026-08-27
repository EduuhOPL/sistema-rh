import { AdjustmentType } from '../../types/rh';

export type ClockSlotType = 'ENTRADA_1' | 'SAIDA_1' | 'ENTRADA_2' | 'SAIDA_2' | 'OUTRA';

export interface DayTimesheet {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  isWeekend: boolean;
  entrada1?: string; // HH:mm
  saida1?: string; // HH:mm
  entrada2?: string; // HH:mm
  saida2?: string; // HH:mm
  totalWorkedMinutes: number;
  balanceMinutes: number; // Saldo relativo à jornada padrão de 8h (480 min)
  status: 'OK' | 'ODD_LOGS' | 'MISSING' | 'PENDING_ADJUSTMENT' | 'APPROVED_ADJUSTMENT' | 'WEEKEND';
  statusLabel: string;
  adjustmentId?: string;
  adjustmentObj?: any;
}

export interface SingleTimeAdjustmentFormData {
  date: string;
  slot: ClockSlotType;
  targetTime: string; // HH:mm (Sem nenhum valor padrão hardcoded no sistema)
  adjustmentType: AdjustmentType;
  justificativa: string;
  file: File | null;
  approveImmediately: boolean; // Para Gestores/RH Admin
}

export interface EmployeeProfileSummary {
  id: string;
  fullName: string;
  cpf?: string;
  cargo: string;
  departamento: string;
  gestorId?: string | null;
}

export type { AdjustmentType };
