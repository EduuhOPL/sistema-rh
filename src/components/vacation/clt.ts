export type RiskStatus = 'NORMAL' | 'ALERTA' | 'VENCIDO_DOBRO';

export interface VacationCycleWindow {
  start: string;
  end: string;
}

export interface ClosedVacationCycle extends VacationCycleWindow {
  concessivoEnd: string;
}

export interface OpenVacationCycle extends VacationCycleWindow {
  monthsCompleted: number;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function monthsBetween(start: Date, end: Date): number {
  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth());
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

/**
 * Retorna o período aquisitivo mais recente já FECHADO (12 meses completos),
 * ou null se o colaborador ainda não completou o primeiro ano de casa.
 */
export function getClosedVacationCycle(dataAdmissao: string, today: Date = new Date()): ClosedVacationCycle | null {
  const admission = new Date(dataAdmissao + 'T00:00:00Z');
  const totalMonths = monthsBetween(admission, today);
  const cyclesCompleted = Math.floor(totalMonths / 12);
  if (cyclesCompleted < 1) return null;

  const start = addMonths(admission, (cyclesCompleted - 1) * 12);
  const end = addMonths(admission, cyclesCompleted * 12);
  const concessivoEnd = addMonths(end, 12);

  return { start: iso(start), end: iso(end), concessivoEnd: iso(concessivoEnd) };
}

/**
 * Retorna o período aquisitivo em curso (ainda acumulando dias).
 */
export function getOpenVacationCycle(dataAdmissao: string, today: Date = new Date()): OpenVacationCycle {
  const admission = new Date(dataAdmissao + 'T00:00:00Z');
  const totalMonths = monthsBetween(admission, today);
  const cyclesCompleted = Math.floor(totalMonths / 12);

  const start = addMonths(admission, cyclesCompleted * 12);
  const end = addMonths(admission, (cyclesCompleted + 1) * 12);
  const monthsCompleted = totalMonths - cyclesCompleted * 12;

  return { start: iso(start), end: iso(end), monthsCompleted };
}

/**
 * Dias de férias proporcionalmente adquiridos (2.5 dias/mês, art. 130 CLT), até 30.
 */
export function daysAccruedForMonths(months: number): number {
  return Math.min(30, Math.round(months * 2.5));
}

/**
 * Risco de vencimento do período concessivo (art. 134/137 CLT: férias não
 * gozadas dentro dos 12 meses seguintes ao aquisitivo geram pagamento em dobro).
 */
export function computeRiskStatus(concessivoEnd: string, today: Date = new Date()): RiskStatus {
  const end = new Date(concessivoEnd + 'T00:00:00Z');
  const diffDays = Math.floor((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'VENCIDO_DOBRO';
  if (diffDays <= 60) return 'ALERTA';
  return 'NORMAL';
}
