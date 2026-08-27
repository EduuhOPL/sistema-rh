import { TimeLogType } from './types';

export const LOG_TYPE_CONFIG: Record<TimeLogType, { label: string; badgeVariant: 'success' | 'warning' | 'info' | 'danger' }> = {
  ENTRADA: { label: 'Entrada Expediente', badgeVariant: 'success' },
  PAUSA_INICIO: { label: 'Saída Almoço / Pausa', badgeVariant: 'warning' },
  PAUSA_FIM: { label: 'Retorno Almoço / Pausa', badgeVariant: 'info' },
  SAIDA: { label: 'Saída Expediente', badgeVariant: 'danger' },
};

export const COMPANY_COORDS = {
  lat: -23.561414,
  lng: -46.655881,
  geofenceRadiusMeters: 200,
};
