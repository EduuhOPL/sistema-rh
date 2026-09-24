import React from 'react';
import { MapPin } from 'lucide-react';
import { Badge, Card } from '../ui';
import { CompanyGeofence, GeoLocationState } from './types';
import { ConsentStatus } from '../../lib/consent/consent';

interface GeofenceCardProps {
  location: GeoLocationState;
  company: CompanyGeofence | null;
  consent: { status: ConsentStatus; grant: () => Promise<void>; deny: () => Promise<void>; saving: boolean };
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

export const GeofenceCard: React.FC<GeofenceCardProps> = ({ location, company, consent }) => {
  const status = consent.status !== 'granted' && consent.status !== 'loading'
    ? { variant: 'info' as const, label: 'Localização não autorizada' }
    : statusBadge(location, company);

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
        {consent.status !== 'granted' && consent.status !== 'loading' && (
          <div className="space-y-2 rounded border border-line bg-app-surface p-2">
            <p className="text-ink-muted">
              {consent.status === 'denied'
                ? 'Você não autorizou o uso da localização: suas batidas são registradas sem local.'
                : 'Sua empresa pode registrar a localização (GPS) no momento da batida, para comprovar onde ela ocorreu. Você autoriza? Sem autorização, a batida é registrada sem local.'}
            </p>
            <div className="flex gap-2">
              <button disabled={consent.saving} onClick={() => consent.grant()} className="rounded bg-accent px-2 py-1 font-bold text-white disabled:opacity-50">Permitir localização</button>
              {consent.status !== 'denied' && (
                <button disabled={consent.saving} onClick={() => consent.deny()} className="rounded border border-line px-2 py-1 font-bold disabled:opacity-50">Não permitir</button>
              )}
            </div>
          </div>
        )}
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
