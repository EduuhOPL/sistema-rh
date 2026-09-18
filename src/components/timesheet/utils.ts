// Auxiliar: Converte minutos totais para HH:mm (+01:15 ou -02:00)
export const formatMinutesToHHMM = (totalMinutes: number): string => {
  const isNegative = totalMinutes < 0;
  const absMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return isNegative ? `-${formatted}` : `+${formatted}`;
};

// Auxiliar determinístico: Extrai "HH:mm" de uma string ISO sem sofrer com fusos horários
export const extractHHMM = (timestampStr: any): string => {
  if (!timestampStr) return '';
  if (typeof timestampStr === 'string' && timestampStr.includes('T')) {
    const timePart = timestampStr.split('T')[1]?.substring(0, 5);
    if (timePart && timePart.length === 5 && timePart.includes(':')) {
      return timePart;
    }
  }
  const dateObj = new Date(timestampStr);
  if (isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

// Auxiliar determinístico: Converte string "HH:mm" em minutos desde o início do dia
export const parseHHMMToMinutes = (timeStr?: string): number | null => {
  if (!timeStr || !timeStr.includes(':')) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
};

export interface SlotAdjustmentLike {
  slot?: string | null;
  target_time?: string | null;
  status: string;
  created_at?: string | null;
}

const SLOT_INDEX: Record<string, number> = { ENTRADA_1: 0, SAIDA_1: 1, ENTRADA_2: 2, SAIDA_2: 3 };

/**
 * Sobrepoe os tratamentos APROVADOS as 4 marcacoes do dia (Portaria 671: a batida
 * original fica intacta; o tratamento e um registro separado). Vale o mais recente
 * por marcacao. 'OUTRA' e tratamentos sem marcacao nao alteram horas.
 */
export const applyApprovedSlotAdjustments = (
  times: (string | undefined)[],
  adjustments: SlotAdjustmentLike[],
): (string | undefined)[] => {
  const result: (string | undefined)[] = [times[0], times[1], times[2], times[3]];
  const approved = adjustments
    .filter((a) => a.status === 'APPROVED' && a.slot != null && a.slot in SLOT_INDEX && a.target_time)
    .sort((a, b) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
  for (const a of approved) {
    result[SLOT_INDEX[a.slot as string]] = String(a.target_time).substring(0, 5);
  }
  return result;
};

