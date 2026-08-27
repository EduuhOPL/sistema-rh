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
