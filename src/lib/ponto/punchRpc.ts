import { supabase } from '../supabaseClient';

export interface PunchArgs {
  type: string;
  pin: string;
  latitude: number | null;
  longitude: number | null;
  deviceInfo: string;
  /** Horario que o aparelho registrou, quando a batida foi feita sem internet. */
  clientTimestamp?: string;
  offline?: boolean;
}

/** O banco ainda nao recebeu a migracao 20261007000001 (funcao nova nao existe). */
export function isMissingNewPunchFunction(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === 'PGRST202' || /could not find the function/i.test(error.message ?? '')));
}

/**
 * Chama a funcao oficial de registro de ponto. Tenta a versao com o horario do aparelho e, se o banco
 * ainda nao tem a migracao, cai na versao anterior (a batida e registrada do mesmo jeito; so nao guarda
 * o horario declarado pelo aparelho).
 */
export async function callPunchRpc(a: PunchArgs) {
  const base = {
    p_type: a.type,
    p_pin: a.pin,
    p_latitude: a.latitude,
    p_longitude: a.longitude,
    p_device_info: a.deviceInfo,
  };
  const res = await supabase.rpc('register_and_sign_time_punch', {
    ...base,
    p_client_timestamp: a.clientTimestamp ?? null,
    p_offline: a.offline ?? false,
  });
  if (isMissingNewPunchFunction(res.error)) {
    return supabase.rpc('register_and_sign_time_punch', base);
  }
  return res;
}
