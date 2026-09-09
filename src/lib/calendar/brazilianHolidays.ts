export interface HolidayItem {
  date: string; // "YYYY-MM-DD"
  name: string;
}

/**
 * Algoritmo de Gauss/Meeus para a data da Páscoa (domingo de Páscoa) no
 * calendário gregoriano — usado para derivar Carnaval e Sexta-feira Santa,
 * que são móveis. Evita cravar uma data "real" errada no código.
 */
function computeEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Feriados nacionais obrigatórios brasileiros para o ano informado. Datas
 * fixas por lei + datas móveis calculadas a partir da Páscoa. Não inclui
 * feriados estaduais/municipais (dependem da localização de cada empresa,
 * fora do escopo genérico deste calendário).
 */
export function getBrazilianNationalHolidays(year: number): HolidayItem[] {
  const easter = computeEasterSunday(year);
  const carnivalTuesday = addDays(easter, -47);
  const goodFriday = addDays(easter, -2);

  return [
    { date: `${year}-01-01`, name: 'Confraternização Universal' },
    { date: toISODate(carnivalTuesday), name: 'Carnaval' },
    { date: toISODate(goodFriday), name: 'Sexta-feira Santa' },
    { date: `${year}-04-21`, name: 'Tiradentes' },
    { date: `${year}-05-01`, name: 'Dia Mundial do Trabalho' },
    { date: `${year}-09-07`, name: 'Independência do Brasil' },
    { date: `${year}-10-12`, name: 'Nossa Senhora Aparecida' },
    { date: `${year}-11-02`, name: 'Finados' },
    { date: `${year}-11-15`, name: 'Proclamação da República' },
    { date: `${year}-11-20`, name: 'Dia Nacional de Zumbi e da Consciência Negra' },
    { date: `${year}-12-25`, name: 'Natal' },
  ].sort((a, b) => a.date.localeCompare(b.date));
}
