import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabaseClient';
import { LEGAL_VERSION } from '../../components/landing/legalContent';

export type ConsentPurpose = 'FACIAL' | 'GEOLOCATION';
export type ConsentStatus = 'loading' | 'granted' | 'denied' | 'unset' | 'error';

interface ConsentRow { purpose: ConsentPurpose; granted: boolean; version: string }

/**
 * Consentimento gravado NO SERVIDOR (append-only, com versao/data/hash do IP), nao no navegador.
 * Vale o ultimo registro da finalidade; se o texto legal mudou de versao, volta a "unset" e pede de novo.
 */
export function useConsent(purpose: ConsentPurpose, enabled = true) {
  const queryClient = useQueryClient();
  const key = ['my-consents'];

  const query = useQuery<ConsentRow[]>({
    queryKey: key,
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_consents');
      if (error) throw error;
      return (data ?? []) as ConsentRow[];
    },
  });

  const record = useMutation({
    mutationFn: async (granted: boolean) => {
      const { error } = await supabase.rpc('record_consent', { p_purpose: purpose, p_granted: granted, p_version: LEGAL_VERSION });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  let status: ConsentStatus = 'loading';
  if (query.isError) status = 'error';
  else if (query.data) {
    const row = query.data.find((c) => c.purpose === purpose);
    status = !row || row.version !== LEGAL_VERSION ? 'unset' : row.granted ? 'granted' : 'denied';
  }

  return { status, grant: () => record.mutateAsync(true), deny: () => record.mutateAsync(false), saving: record.isPending };
}
