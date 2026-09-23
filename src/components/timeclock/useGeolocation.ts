import { useCallback, useState } from 'react';
import { CompanyGeofence, GeoLocationState } from './types';
import { calculateHaversineDistanceMeters } from './utils';

const INITIAL_STATE: GeoLocationState = {
  lat: null,
  lng: null,
  accuracy: null,
  distanceFromCompanyMeters: null,
  isInsideGeofence: null,
  error: null,
  fetching: false,
};

/**
 * Captura o GPS real do navegador. Nunca inventa coordenada, distância ou validação:
 * se o GPS falhar ou a empresa não tiver geocerca configurada, o estado fica "não sabemos"
 * (null), não "dentro da cerca". A batida de ponto continua permitida sem GPS — quem decide
 * bloquear ou não é a empresa (campo `enabled`), não este hook.
 */
export function useGeolocation(company: CompanyGeofence | null) {
  const [location, setLocation] = useState<GeoLocationState>(INITIAL_STATE);

  const captureLocation = useCallback((): Promise<{ lat: number | null; lng: number | null }> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setLocation({ ...INITIAL_STATE, error: 'GPS não suportado neste dispositivo' });
        resolve({ lat: null, lng: null });
        return;
      }

      setLocation((prev) => ({ ...prev, fetching: true, error: null }));

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const hasCompanyPoint = company?.lat != null && company?.lng != null;
          const dist = hasCompanyPoint
            ? calculateHaversineDistanceMeters(lat, lng, company!.lat!, company!.lng!)
            : null;

          setLocation({
            lat,
            lng,
            accuracy: pos.coords.accuracy,
            distanceFromCompanyMeters: dist,
            isInsideGeofence: dist === null ? null : dist <= (company?.radiusMeters ?? 0),
            error: null,
            fetching: false,
          });

          resolve({ lat, lng });
        },
        (err) => {
          setLocation({ ...INITIAL_STATE, error: err.message || 'GPS negado ou indisponível' });
          resolve({ lat: null, lng: null });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    });
  }, [company]);

  return { location, captureLocation };
}
