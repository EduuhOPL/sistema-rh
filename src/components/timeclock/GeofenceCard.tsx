import React from 'react';
import { MapPin } from 'lucide-react';
import { Badge, Card } from '../ui';
import { CompanyGeofence, GeoLocationState } from './types';

interface GeofenceCardProps {
  location: GeoLocationState;
  company: CompanyGeofence | null;
}

function statusBadge(location: GeoLocationState, company: CompanyGeofence | null) {
  if (location.fetching) return { variant: 'info' as const, label: 'Localizando...' };
  if (location.error || location.lat === null) return { variant: 'warning' as const, label: 'Sem localização (GPS indisponível)' };
  if (!company?.enabled) return { variant: 'info' as const, label: 'Geocerca não exigida pela empresa' };
  if (location.isInsideGeofence === null) return { variant: 'warning' as const, label: 'Geocerca não configurada' };
  return location.isInsideGeofence
    ? { variant: 'success' as const, label: 'Dentro da Cerca ✓' }
    : { variant: 'warning' as const, label: 'Fora da Cerca (Remoto)' };
}

export const GeofenceCard: React.FC<GeofenceCardProps> = ({ location, company }) => {
  const status = statusBadge(location, company);

  return (
    <Card
      header={
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-ok" />
          <span className="uppercase tracking-wider text-xs">Cerca Geográfica (GPS)</span>
        </div>
      }
    >
      <div className="p-3 bg-app-raised rounded border border-line space-y-2 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Local:</span>
          <span className="font-bold text-ink text-right">{company?.addressLabel ?? 'Carregando...'}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Distância:</span>
          <span className="font-mono font-bold text-ink tabular-nums">
            {location.distanceFromCompanyMeters !== null ? `${location.distanceFromCompanyMeters} metros` : '—'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Validação:</span>
          <Badge variant={status.variant} size="sm">
            {status.label}
          </Badge>
        </div>
      </div>
    </Card>
  );
};
