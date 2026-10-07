export type TimeLogType = 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA';

export interface TimeLog {
  id: string;
  user_id: string;
  timestamp: string;
  type: TimeLogType;
  latitude?: number | null;
  longitude?: number | null;
  ip_address?: string | null;
  device_info?: string | null;
  previous_hash?: string | null;
  signature_hash?: string | null;
  /** Horário declarado pelo aparelho em batida feita offline (fora da assinatura). */
  client_timestamp?: string | null;
  submitted_offline?: boolean;
  created_at: string;
}

export interface GeoLocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  distanceFromCompanyMeters: number | null;
  /** null = ainda não sabemos (GPS não capturado, ou empresa sem geocerca configurada) */
  isInsideGeofence: boolean | null;
  error: string | null;
  fetching: boolean;
}

/** Geocerca real da empresa do colaborador logado (nunca um valor fixo/inventado). */
export interface CompanyGeofence {
  addressLabel: string;
  enabled: boolean;
  lat: number | null;
  lng: number | null;
  radiusMeters: number;
}
