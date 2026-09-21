const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export interface MonthOption {
  value: string; // AAAA-MM
  label: string; // "Setembro / 2026"
}

/** Os ultimos `count` meses (o mes de `now` primeiro), para seletores de periodo. */
export function recentMonths(now: Date, count = 12): MonthOption[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const month = d.getUTCMonth();
    return {
      value: `${d.getUTCFullYear()}-${String(month + 1).padStart(2, '0')}`,
      label: `${MONTH_NAMES[month]} / ${d.getUTCFullYear()}`,
    };
  });
}
