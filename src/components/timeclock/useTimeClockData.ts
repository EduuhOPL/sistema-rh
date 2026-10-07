import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { signTimePunch, SignedTimeLog } from '../../lib/crypto/pontoSignatureService';
import { RateLimiter } from '../../lib/security/rateLimiter';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { usePontoStore } from '../../store/usePontoStore';
import { useUIStore } from '../../store/useUIStore';
import { TimeLog, TimeLogType } from './types';
import { LOG_TYPE_CONFIG } from './constants';
import { useGeolocation } from './useGeolocation';
import { useCompanyGeofence } from './useCompanyGeofence';
import { useConsent } from '../../lib/consent/consent';
import { useDeviceTrust } from './useDeviceTrust';
import { saveOfflinePunch, getPendingOfflineCount } from '../../lib/pwa/offlineStorage';
import { callPunchRpc } from '../../lib/ponto/punchRpc';
import { useServerClock } from './useServerClock';

export function useTimeClockData() {
  const { profile } = useAuth();
  const isOffline = usePontoStore((s) => s.isOffline);
  const companyGeofence = useCompanyGeofence();
  const { location, captureLocation: captureGps } = useGeolocation(companyGeofence);
  const geoConsent = useConsent('GEOLOCATION', Boolean(profile?.id));
  // Sem consentimento (ou recusado) a localizacao nao e nem pedida ao navegador: a batida sai sem local.
  const captureLocation = useCallback(
    async (): Promise<{ lat: number | null; lng: number | null }> =>
      geoConsent.status === 'granted' ? captureGps() : { lat: null, lng: null },
    [geoConsent.status, captureGps],
  );
  const { deviceInfo, isDeviceTrusted, registerCurrentDeviceAsTrusted } = useDeviceTrust(profile?.id);

  const { now: currentTime, serverNow, synced: clockSynced } = useServerClock(isOffline);
  const [selectedType, setSelectedType] = useState<TimeLogType>('ENTRADA');
  const [todayLogs, setTodayLogs] = useState<SignedTimeLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [pinCode, setPinCode] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);
  const [lastReceipt, setLastReceipt] = useState<SignedTimeLog | null>(null);

  useEffect(() => {
    captureLocation();
    if (!profile?.id) return;

    const loadLocalFallbackLogs = () => {
      const storedLogs = localStorage.getItem(`time_logs_${profile.id}_${new Date().toISOString().split('T')[0]}`);
      if (storedLogs) {
        try {
          setTodayLogs(JSON.parse(storedLogs));
        } catch (e) {
          console.error(e);
        }
      }
    };

    if (isSupabaseConfigured) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      supabase
        .from('time_logs')
        .select('*')
        .eq('user_id', profile.id)
        .gte('timestamp', startOfDay.toISOString())
        .order('timestamp', { ascending: true })
        .then(({ data, error }) => {
          if (error) {
            console.error(error);
            loadLocalFallbackLogs();
            return;
          }
          setTodayLogs(
            (data ?? []).map((row) => ({
              ...row,
              hashSignature: row.signature_hash,
              signedAt: row.created_at,
              alg: 'SHA-256-SERVER',
            }))
          );
        });
    } else {
      loadLocalFallbackLogs();
    }
  }, [profile?.id, captureLocation]);

  useEffect(() => {
    if (todayLogs.length > 0) {
      const last = todayLogs[todayLogs.length - 1];
      switch (last.type) {
        case 'ENTRADA':
          setSelectedType('PAUSA_INICIO');
          break;
        case 'PAUSA_INICIO':
          setSelectedType('PAUSA_FIM');
          break;
        case 'PAUSA_FIM':
          setSelectedType('SAIDA');
          break;
        case 'SAIDA':
          setSelectedType('ENTRADA');
          break;
      }
    }
  }, [todayLogs]);

  const handlePinDigit = (digit: string) => {
    if (pinCode.length < 4) {
      setPinCode((prev) => prev + digit);
      setPinError(false);
    }
  };

  const handlePinDelete = () => {
    setPinCode((prev) => prev.slice(0, -1));
  };

  const handlePinClear = () => {
    setPinCode('');
    setPinError(false);
  };

  const handleRegisterPunch = async () => {
    if (!profile) return;

    if (pinCode.length !== 4) {
      setPinError(true);
      return;
    }

    // Rate Limiting anti-spam / debounce (checagem server-side via RPC, com fallback local se offline)
    const rateCheck = await RateLimiter.checkAndConsumeAsync(profile.id, 'PUNCH_CLOCK');
    if (!rateCheck.allowed) {
      const wait = rateCheck.retryAfterSeconds ?? 15;
      useUIStore.getState().addNotification({
        type: 'warning',
        title: 'Intervalo Mínimo Não Respeitado',
        message: `Aguarde ${wait}s antes de registrar uma nova batida de ponto.`,
      });
      return;
    }

    setIsLoading(true);
    try {
      const coords = await captureLocation();

      // Online: o servidor gera timestamp oficial, calcula o encadeamento de hash
      // a partir do último registro em `time_logs` e assina com pgcrypto (RPC
      // `register_and_sign_time_punch`). Isso é o que impede a forja da cadeia —
      // por isso não há fallback silencioso para a assinatura local aqui: se a
      // chamada falhar, o usuário precisa saber que a batida NÃO foi oficializada.
      if (isSupabaseConfigured && !isOffline) {
        const { data, error } = await callPunchRpc({
          type: selectedType,
          pin: pinCode,
          latitude: coords.lat,
          longitude: coords.lng,
          deviceInfo: deviceInfo.fingerprintHash,
        });

        if (error) {
          if (error.message.includes('PIN incorreto')) {
            setPinError(true);
            setPinCode('');
            useUIStore.getState().addNotification({
              type: 'error',
              title: 'PIN Incorreto',
              message: 'O PIN digitado não confere com o PIN cadastrado para este colaborador.',
            });
            return;
          }
          throw error;
        }

        const signedPunch: SignedTimeLog = {
          ...(data as TimeLog),
          hashSignature: data.signature_hash,
          signedAt: data.created_at,
          alg: data.alg,
        };

        setTodayLogs((prev) => [...prev, signedPunch]);
        setLastReceipt(signedPunch);
        setPinCode('');

        // Confiança no primeiro uso: um PIN + senha corretos já autenticaram o
        // colaborador, então este dispositivo passa a ser reconhecido no servidor
        // para os próximos acessos.
        if (!isDeviceTrusted) {
          registerCurrentDeviceAsTrusted();
        }

        useUIStore.getState().addNotification({
          type: 'success',
          title: 'Ponto Registrado com Sucesso!',
          message: `${LOG_TYPE_CONFIG[selectedType].label} assinado digitalmente pelo servidor (Portaria 671).`,
        });
        return;
      }

      // Offline: sem rede não há como chamar a RPC segura. Mantemos o registro
      // local (assinatura SHA-256 sem segredo) apenas como comprovante provisório
      // — ele fica marcado como pendente de sincronização, não como oficial.
      // Horario do aparelho corrigido pelo desvio em relacao ao servidor (ultima sincronizacao). E o horario
      // que o aparelho declara; o horario oficial sera o do servidor quando a batida for enviada.
      const nowISO = serverNow().toISOString();
      const previousHash = todayLogs.length > 0 ? todayLogs[todayLogs.length - 1].hashSignature : 'GENESIS_BLOCK_2026';

      const rawPunchItem: TimeLog = {
        id: `offline-${Date.now()}`,
        user_id: profile.id,
        timestamp: nowISO,
        type: selectedType,
        latitude: coords.lat,
        longitude: coords.lng,
        device_info: deviceInfo.fingerprintHash,
        previous_hash: previousHash,
        created_at: nowISO,
      };

      const signedPunch = await signTimePunch(rawPunchItem);
      signedPunch.alg = 'SHA-256-LOCAL-PENDING-SYNC';

      // Enfileira no IndexedDB para envio real ao voltar a conexão
      // (syncOfflineQueue chama a mesma RPC oficial do fluxo online).
      await saveOfflinePunch(rawPunchItem, signedPunch.hashSignature, pinCode);
      usePontoStore.getState().setPendingOfflineCount(await getPendingOfflineCount());

      const updatedLogs = [...todayLogs, signedPunch];
      setTodayLogs(updatedLogs);
      setLastReceipt(signedPunch);
      setPinCode('');

      const startOfDayStr = new Date().toISOString().split('T')[0];
      localStorage.setItem(`time_logs_${profile.id}_${startOfDayStr}`, JSON.stringify(updatedLogs));

      useUIStore.getState().addNotification({
        type: 'warning',
        title: 'Ponto Registrado Localmente (Offline)',
        message: `${LOG_TYPE_CONFIG[selectedType].label} salvo neste dispositivo e pendente de sincronização. Só é oficializado quando a conexão voltar, e o horário oficial será o do envio; o horário desta batida fica guardado junto.`,
      });
    } catch (err) {
      console.error(err);
      useUIStore.getState().addNotification({
        type: 'error',
        title: 'Falha ao Registrar Ponto',
        message: 'Não foi possível assinar a batida no servidor. Tente novamente.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    profile,
    isOffline,
    currentTime,
    clockSynced,
    selectedType,
    setSelectedType,
    todayLogs,
    isLoading,
    pinCode,
    pinError,
    deviceInfo,
    isDeviceTrusted,
    lastReceipt,
    location,
    companyGeofence,
    geoConsent,
    handlePinDigit,
    handlePinDelete,
    handlePinClear,
    handleRegisterPunch,
  };
}
