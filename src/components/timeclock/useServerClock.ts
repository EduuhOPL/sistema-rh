import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { computeClockOffset } from '../../lib/ponto/serverClock';

const RESYNC_MS = 5 * 60 * 1000;

/**
 * Relogio da tela de ponto alinhado ao horario do servidor (funcao server_time). Sem rede, ou se o banco
 * ainda nao tem a funcao, usa o relogio do aparelho e sinaliza `synced = false`.
 * Offline, mantem o ultimo desvio calculado (estimativa).
 */
export function useServerClock(isOffline: boolean) {
  const offsetRef = useRef(0);
  const [synced, setSynced] = useState(false);
  const [now, setNow] = useState<Date>(new Date());

  const sync = useCallback(async () => {
    if (!isSupabaseConfigured || isOffline) return;
    const started = Date.now();
    const { data, error } = await supabase.rpc('server_time');
    if (error || typeof data !== 'string') return;
    const offset = computeClockOffset(data, started, Date.now());
    if (offset === null) return;
    offsetRef.current = offset;
    setSynced(true);
  }, [isOffline]);

  useEffect(() => {
    sync();
    const resync = setInterval(sync, RESYNC_MS);
    return () => clearInterval(resync);
  }, [sync]);

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date(Date.now() + offsetRef.current)), 1000);
    return () => clearInterval(tick);
  }, []);

  /** Horario atual estimado do servidor (ou do aparelho, se ainda nao sincronizou). */
  const serverNow = useCallback(() => new Date(Date.now() + offsetRef.current), []);

  return { now, serverNow, synced };
}
