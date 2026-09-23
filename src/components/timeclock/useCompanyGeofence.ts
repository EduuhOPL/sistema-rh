import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { CompanyGeofence } from './types';

function formatAddress(endereco: any): string {
  if (!endereco?.logradouro) return 'Endereço não cadastrado';
  const { logradouro, numero, bairro, cidade, uf } = endereco;
  return [`${logradouro}${numero ? `, ${numero}` : ''}`, bairro, cidade && uf ? `${cidade}/${uf}` : cidade]
    .filter(Boolean)
    .join(' — ');
}

/** Geocerca e endereço reais da empresa do colaborador logado — nunca um valor fixo. */
export function useCompanyGeofence(): CompanyGeofence | null {
  const { profile } = useAuth();
  const [geofence, setGeofence] = useState<CompanyGeofence | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !profile?.companyId) return;

    supabase
      .from('companies')
      .select('endereco, geofence_enabled, geofence_lat, geofence_lng, geofence_radius_meters')
      .eq('id', profile.companyId)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          console.error('Não foi possível carregar a geocerca da empresa:', error);
          return;
        }
        setGeofence({
          addressLabel: formatAddress(data.endereco),
          enabled: data.geofence_enabled,
          lat: data.geofence_lat ?? null,
          lng: data.geofence_lng ?? null,
          radiusMeters: data.geofence_radius_meters,
        });
      });
  }, [profile?.companyId]);

  return geofence;
}
