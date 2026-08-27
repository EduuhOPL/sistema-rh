import { DayTimesheet, ClockSlotType } from './types';

// Badges de Status do Espelho de Ponto
export const STATUS_BADGES: Record<
  DayTimesheet['status'],
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  OK: { label: 'Normal', variant: 'success' },
  ODD_LOGS: { label: 'Batida Ímpar', variant: 'warning' },
  MISSING: { label: 'Sem Registro', variant: 'danger' },
  PENDING_ADJUSTMENT: { label: 'Tratamento Pendente', variant: 'warning' },
  APPROVED_ADJUSTMENT: { label: 'Tratado (Portaria 671)', variant: 'info' },
  WEEKEND: { label: 'Folga', variant: 'neutral' },
};

// Mapeamento legível de turnos/slots
export const SLOT_LABELS: Record<ClockSlotType, string> = {
  ENTRADA_1: 'Entrada 1 (Início Expediente)',
  SAIDA_1: 'Saída 1 (Intervalo / Almoço)',
  ENTRADA_2: 'Entrada 2 (Retorno Intervalo)',
  SAIDA_2: 'Saída 2 (Fim Expediente)',
  OUTRA: 'Outra Marcação Avulsa',
};

// Mapeamento de slots para tipos de log
export const SLOT_LOG_TYPES: Record<ClockSlotType, 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA'> = {
  ENTRADA_1: 'ENTRADA',
  SAIDA_1: 'PAUSA_INICIO',
  ENTRADA_2: 'PAUSA_FIM',
  SAIDA_2: 'SAIDA',
  OUTRA: 'ENTRADA',
};

export const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
