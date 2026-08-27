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
  created_at: string;
}

export interface GeoLocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  distanceFromCompanyMeters: number | null;
  isInsideGeofence: boolean;
  error: string | null;
  fetching: boolean;
}
