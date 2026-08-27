import React from 'react';
import { MapPin } from 'lucide-react';
import { Badge, Card } from '../ui';
import { GeoLocationState } from './types';

interface GeofenceCardProps {
  location: GeoLocationState;
}

export const GeofenceCard: React.FC<GeofenceCardProps> = ({ location }) => (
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
        <span className="font-bold text-ink">Matriz São Paulo (Av. Paulista)</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-ink-muted">Distância:</span>
        <span className="font-mono font-bold text-ink tabular-nums">
          {location.distanceFromCompanyMeters !== null ? `${location.distanceFromCompanyMeters} metros` : 'Calculando...'}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-ink-muted">Validação:</span>
        <Badge variant={location.isInsideGeofence ? 'success' : 'warning'} size="sm">
          {location.isInsideGeofence ? 'Dentro da Cerca ✓' : 'Fora da Cerca (Remoto)'}
        </Badge>
      </div>
    </div>
  </Card>
);
