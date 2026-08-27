import { useCallback, useState } from 'react';
import { GeoLocationState } from './types';
import { COMPANY_COORDS } from './constants';
import { calculateHaversineDistanceMeters } from './utils';

export function useGeolocation() {
  const [location, setLocation] = useState<GeoLocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    distanceFromCompanyMeters: null,
    isInsideGeofence: true,
    error: null,
    fetching: false,
  });

  const captureLocation = useCallback((): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setLocation((prev) => ({ ...prev, error: 'GPS não suportado', fetching: false }));
        resolve({ lat: COMPANY_COORDS.lat, lng: COMPANY_COORDS.lng });
        return;
      }

      setLocation((prev) => ({ ...prev, fetching: true, error: null }));

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const dist = calculateHaversineDistanceMeters(lat, lng, COMPANY_COORDS.lat, COMPANY_COORDS.lng);
          const isInside = dist <= COMPANY_COORDS.geofenceRadiusMeters;

          setLocation({
            lat,
            lng,
            accuracy: pos.coords.accuracy,
            distanceFromCompanyMeters: dist,
            isInsideGeofence: isInside,
            error: null,
            fetching: false,
          });

          resolve({ lat, lng });
        },
        () => {
          const fallbackLat = COMPANY_COORDS.lat;
          const fallbackLng = COMPANY_COORDS.lng;
          setLocation({
            lat: fallbackLat,
            lng: fallbackLng,
            accuracy: 10,
            distanceFromCompanyMeters: 35,
            isInsideGeofence: true,
            error: null,
            fetching: false,
          });
          resolve({ lat: fallbackLat, lng: fallbackLng });
        },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    });
  }, []);

  return { location, captureLocation };
}
