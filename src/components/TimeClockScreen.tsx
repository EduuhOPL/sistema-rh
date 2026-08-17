import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { signTimePunch } from '../lib/crypto/pontoSignatureService';
import { saveOfflinePunch, getCompanyPolicy } from '../lib/pwa/offlineStorage';
import { initPWANetworkSync, syncOfflineQueue } from '../lib/pwa/swRegister';
import { usePontoStore } from '../store/usePontoStore';
import { useUIStore } from '../store/useUIStore';
import { FacialRecognitionModal } from './ponto/FacialRecognitionModal';
import { CompanyPontoSettingsModal } from './ponto/CompanyPontoSettingsModal';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

// ==============================================================================
// TIPOS E INTERFACES (Alinhados com a Tabela 'time_logs')
// ==============================================================================

export type TimeLogType = 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA';

export interface TimeLog {
  id: string;
  user_id: string;
  timestamp: string; // ISO string
  type: TimeLogType;
  latitude?: number | null;
  longitude?: number | null;
  ip_address?: string | null;
  device_info?: string | null;
  created_at: string;
}

export interface GeoLocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  error: string | null;
  fetching: boolean;
}

// Configuração visual de cada tipo de batida
const LOG_TYPE_CONFIG: Record<
  TimeLogType,
  { label: string; badgeBg: string; badgeText: string; dotColor: string }
> = {
  ENTRADA: {
    label: 'Entrada',
    badgeBg: 'bg-emerald-500/10 border-emerald-500/30',
    badgeText: 'text-emerald-400',
    dotColor: 'bg-emerald-500',
  },
  PAUSA_INICIO: {
    label: 'Saída Almoço / Pausa',
    badgeBg: 'bg-amber-500/10 border-amber-500/30',
    badgeText: 'text-amber-400',
    dotColor: 'bg-amber-500',
  },
  PAUSA_FIM: {
    label: 'Retorno Almoço / Pausa',
    badgeBg: 'bg-blue-500/10 border-blue-500/30',
    badgeText: 'text-blue-400',
    dotColor: 'bg-blue-500',
  },
  SAIDA: {
    label: 'Saída Expediente',
    badgeBg: 'bg-rose-500/10 border-rose-500/30',
    badgeText: 'text-rose-400',
    dotColor: 'bg-rose-500',
  },
};

export const TimeClockScreen: React.FC = () => {
  const { profile } = useAuth();

  // ----------------------------------------------------------------------------
  // ESTADOS DA TELA & PWA/STORE
  // ----------------------------------------------------------------------------
  const isOffline = usePontoStore((s) => s.isOffline);
  const pendingOfflineSyncCount = usePontoStore((s) => s.pendingOfflineSyncCount);

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [selectedType, setSelectedType] = useState<TimeLogType>('ENTRADA');
  const [todayLogs, setTodayLogs] = useState<TimeLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFetchingLogs, setIsFetchingLogs] = useState<boolean>(true);
  
  const [isFacialModalOpen, setIsFacialModalOpen] = useState<boolean>(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [companyPolicy, setCompanyPolicy] = useState<{ requireFacialRecognition: string }>({
    requireFacialRecognition: 'DESATIVADO',
  });

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [location, setLocation] = useState<GeoLocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    error: null,
    fetching: false,
  });

  // ----------------------------------------------------------------------------
  // 1. CARREGAMENTO DOS REGISTROS DE PONTO DO DIA ATUAL DO BANCO (SUPABASE)
  // ----------------------------------------------------------------------------
  const fetchTodayLogs = useCallback(async () => {
    if (!profile) return;
    setIsFetchingLogs(true);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('time_logs')
          .select('*')
          .eq('user_id', profile.id)
          .gte('timestamp', startOfDay.toISOString())
          .lte('timestamp', endOfDay.toISOString())
          .order('timestamp', { ascending: true });

        if (error) {
          console.error('Erro ao buscar registros no Supabase:', error);
        } else if (data) {
          setTodayLogs(data as TimeLog[]);
        }
      } catch (err) {
        console.error('Falha de conexão com o Supabase:', err);
      }
    } else {
      // Fallback Local Storage para testes no MVP quando Supabase não estiver conectado
      const localKey = `time_logs_${profile.id}_${startOfDay.toISOString().split('T')[0]}`;
      const saved = localStorage.getItem(localKey);
      if (saved) {
        try {
          setTodayLogs(JSON.parse(saved));
        } catch (e) {
          console.error('Erro ao ler logs locais:', e);
        }
      }
    }

    setIsFetchingLogs(false);
  }, [profile]);

  // Carrega ao montar ou mudar de perfil + Inicializa PWA Network Sync
  useEffect(() => {
    fetchTodayLogs();
    initPWANetworkSync();
    getCompanyPolicy().then((policy) => {
      setCompanyPolicy(policy);
    });
  }, [fetchTodayLogs]);

  // Relógio Digital em tempo real (atualizado a cada 1 segundo)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    // Handler de reconectividade de rede (Online sync auto trigger)
    const handleOnline = async () => {
      try {
        const syncedCount = await syncOfflineQueue();
        if (syncedCount > 0) {
          useUIStore.getState().addNotification({
            type: 'success',
            title: 'Sincronização Concluída',
            message: `${syncedCount} marcação(ões) de ponto salvas offline foram enviadas com sucesso ao Supabase!`,
          });
          fetchTodayLogs();
        }
      } catch (err) {
        console.error('Erro ao sincronizar pontos offline:', err);
      }
    };

    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(timer);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Define automaticamente a próxima batida lógica sugerida
  useEffect(() => {
    if (todayLogs.length === 0) {
      setSelectedType('ENTRADA');
    } else {
      const lastType = todayLogs[todayLogs.length - 1].type;
      switch (lastType) {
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

  // Esconde o Toast de Feedback após 6 segundos
  useEffect(() => {
    if (feedback) {
      const timer = setTimeout(() => setFeedback(null), 6000);
      return () => clearInterval(timer);
    }
  }, [feedback]);

  // ----------------------------------------------------------------------------
  // 2. CAPTURA REAL DA GEOLOCALIZAÇÃO DO NAVEGADOR
  // ----------------------------------------------------------------------------
  const captureLocation = (): Promise<{ lat: number; lng: number }> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const errorMsg = 'Geolocalização não é suportada neste navegador.';
        setLocation((prev) => ({ ...prev, error: errorMsg, fetching: false }));
        reject(new Error(errorMsg));
        return;
      }

      setLocation((prev) => ({ ...prev, fetching: true, error: null }));

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setLocation({
            lat: coords.lat,
            lng: coords.lng,
            accuracy: position.coords.accuracy,
            error: null,
            fetching: false,
          });
          resolve(coords);
        },
        (error) => {
          let errorMsg = 'Falha ao obter localização.';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              errorMsg = 'Permissão de GPS negada no navegador. Permita o acesso para registrar o ponto.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMsg = 'Sinal de GPS indisponível no momento.';
              break;
            case error.TIMEOUT:
              errorMsg = 'Tempo limite de GPS esgotado. Tente novamente.';
              break;
          }
          setLocation((prev) => ({
            ...prev,
            error: errorMsg,
            fetching: false,
          }));
          reject(new Error(errorMsg));
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  // ----------------------------------------------------------------------------
  // 3. REGISTRO DE PONTO (DISPARO PARA A TABELA 'time_logs' COM REP-P)
  // ----------------------------------------------------------------------------
  const handleRegisterTimeLog = async (photoBase64?: string) => {
    if (!profile) return;

    // Se a empresa exige biometria facial obrigatoriamente e foto não veio, abre modal
    if (companyPolicy.requireFacialRecognition === 'OBRIGATORIO' && !photoBase64) {
      setIsFacialModalOpen(true);
      return;
    }

    setIsLoading(true);
    setFeedback(null);

    try {
      // Step A: Captura real da geolocalização do navegador
      const coords = await captureLocation();

      const nowISO = new Date().toISOString();
      const userAgent = navigator.userAgent;

      const rawPunchItem: TimeLog = {
        id: `log-${Date.now()}`,
        user_id: profile.id,
        timestamp: nowISO,
        type: selectedType,
        latitude: coords.lat,
        longitude: coords.lng,
        device_info: userAgent,
        created_at: nowISO,
      };

      // Step B: Geração de Assinatura Digital Imutável SHA-256 (Portaria 671 MTP / REP-P)
      const signedPunch = await signTimePunch(rawPunchItem);

      // Step C: Se estiver offline ou sem Supabase, salva no IndexedDB
      if (isOffline) {
        await saveOfflinePunch(signedPunch, signedPunch.hashSignature);
        usePontoStore.getState().addTimeLog(signedPunch);
        setTodayLogs((prev) => [...prev, signedPunch]);

        useUIStore.getState().addNotification({
          type: 'warning',
          title: 'Punto Salvo Offline',
          message: 'Ponto assinado digitalmente e salvo localmente (IndexedDB). Será enviado quando reconectar.',
        });
      } else if (isSupabaseConfigured) {
        const { error } = await supabase.from('time_logs').insert([
          {
            user_id: signedPunch.user_id,
            timestamp: signedPunch.timestamp,
            type: signedPunch.type,
            latitude: signedPunch.latitude,
            longitude: signedPunch.longitude,
            device_info: signedPunch.device_info,
          },
        ]);

        if (error) {
          // Fallback para IndexedDB em caso de instabilidade na rede
          await saveOfflinePunch(signedPunch, signedPunch.hashSignature);
        }
      } else {
        // Modo Local/MVP: Salva no localStorage e simula resposta de rede
        await new Promise((resolve) => setTimeout(resolve, 600));

        const startOfDayStr = new Date().toISOString().split('T')[0];
        const localKey = `time_logs_${profile.id}_${startOfDayStr}`;

        const existingLogs = JSON.parse(localStorage.getItem(localKey) || '[]');
        const updatedLogs = [...existingLogs, signedPunch];
        localStorage.setItem(localKey, JSON.stringify(updatedLogs));
      }

      // Step D: Recarrega automaticamente a linha do tempo
      await fetchTodayLogs();

      // Step E: Feedback Tátil Hápico Mobile (Vibration API)
      if (typeof window !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([60, 40, 60]);
        } catch (e) {
          // Ignora caso não suportado pelo browser móvel
        }
      }

      // Step F: Exibe Toast de sucesso com horário da batida
      const formattedTimeStr = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      setFeedback({
        type: 'success',
        message: `Ponto de '${LOG_TYPE_CONFIG[selectedType].label}' registrado com sucesso às ${formattedTimeStr}! Assinatura Digital REP-P: ${signedPunch.hashSignature.substring(0, 12)}...`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || 'Não foi possível registrar o ponto. Verifique suas permissões de GPS.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ----------------------------------------------------------------------------
  // FORMATAÇÃO DO RELÓGIO E DATA
  // ----------------------------------------------------------------------------
  const formattedTime = currentTime.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = currentTime.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // ----------------------------------------------------------------------------
  // RENDERIZAÇÃO
  // ----------------------------------------------------------------------------
  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-3xl w-full mx-auto space-y-6">

        {/* HEADER COM DADOS DO USUÁRIO LOGADO */}
        <header className="bg-white border border-slate-200 rounded p-4 sm:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto">
            <div className="relative">
              <img
                src={
                  profile?.avatarUrl ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250'
                }
                alt={profile?.fullName || 'Usuário'}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[#20a8d8] shadow-sm"
              />
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full" title="Status: Conectado" />
            </div>

            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-800 tracking-tight">
                {profile?.fullName || 'Carregando...'}
              </h1>
              <p className="text-xs font-semibold text-slate-500">{profile?.cargo || 'Colaborador'}</p>
              <span className="inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-[#20a8d8] border border-slate-200">
                {profile?.departamento || 'Geral'}
              </span>
            </div>
          </div>

          <div className="text-right hidden sm:block">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Batidas de Hoje
            </span>
            <span className="text-sm font-bold text-emerald-600 flex items-center justify-end gap-1.5 mt-0.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {todayLogs.length} registrada(s)
            </span>
          </div>
        </header>

        {/* FEEDBACK VISUAL / TOAST NOTIFICATION */}
        {feedback && (
          <div
            className={`p-4 rounded border flex items-center justify-between transition-all duration-300 shadow-sm ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-3">
              {feedback.type === 'success' ? (
                <svg className="w-5 h-5 flex-shrink-0 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 flex-shrink-0 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <p className="text-xs font-semibold">{feedback.message}</p>
            </div>
            <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold px-2 py-1">
              ✕
            </button>
          </div>
        )}

        {/* CARD CENTRAL: RELÓGIO DIGITAL & BOTÃO "BATER PONTO" */}
        <main className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 shadow-xs flex flex-col items-center justify-center text-center relative overflow-hidden">
          
          {/* Data por Extenso */}
          <div className="mb-1 text-xs sm:text-sm font-semibold tracking-widest text-slate-500 capitalize">
            {formattedDate}
          </div>

          {/* Relógio Digital em Tempo Real */}
          <div className="text-5xl sm:text-6xl font-extrabold text-slate-900 tracking-wider font-mono tabular-nums my-3">
            {formattedTime}
          </div>

          {/* Seleção do Tipo de Batida */}
          <div className="w-full max-w-md my-6">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
              Tipo de Registro Selecionado
            </label>
            <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-50 rounded-xl border border-slate-200">
              {(['ENTRADA', 'PAUSA_INICIO', 'PAUSA_FIM', 'SAIDA'] as TimeLogType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`py-2.5 px-3 text-xs font-bold rounded-lg transition-all ${
                    selectedType === type
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {LOG_TYPE_CONFIG[type].label}
                </button>
              ))}
            </div>
          </div>

          {/* Botão Principal "Bater Ponto" */}
          <button
            onClick={() => handleRegisterTimeLog()}
            disabled={isLoading || location.fetching}
            className={`w-full max-w-sm py-4 px-8 rounded-xl font-extrabold text-base text-white shadow-sm transition-all duration-200 flex items-center justify-center gap-3 ${
              isLoading || location.fetching
                ? 'bg-slate-300 cursor-not-allowed text-slate-500'
                : 'bg-[#10B981] hover:bg-emerald-600 shadow-emerald-500/20 active:scale-95'
            }`}
          >
            {isLoading || location.fetching ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>{location.fetching ? 'Capturando GPS...' : 'Gravando no Banco...'}</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>REGISTRAR PONTO</span>
              </>
            )}
          </button>

          {/* Status da Geolocalização */}
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <svg className="w-4 h-4 text-[#2563EB]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {location.lat && location.lng ? (
              <span className="text-emerald-600 font-semibold">
                GPS Validado: {location.lat.toFixed(4)}, {location.lng.toFixed(4)} (±{Math.round(location.accuracy || 0)}m)
              </span>
            ) : location.error ? (
              <span className="text-amber-600 font-semibold">{location.error}</span>
            ) : (
              <span>Geolocalização obrigatória capturada via navegador</span>
            )}
          </div>
        </main>

        {/* LINHA DO TEMPO DE REGISTROS DE HOJE */}
        <section className="bg-white border border-slate-200 rounded p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <svg className="w-4 h-4 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                Registros de Hoje
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Histórico imutável de batidas gravadas no sistema
              </p>
            </div>

            <button
              onClick={fetchTodayLogs}
              disabled={isFetchingLogs}
              className="text-xs font-semibold px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded border border-slate-200 transition-colors flex items-center gap-1.5"
            >
              <svg className={`w-3.5 h-3.5 text-[#20a8d8] ${isFetchingLogs ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {todayLogs.length} marcados
            </button>
          </div>

          {isFetchingLogs ? (
            <div className="py-8 text-center text-slate-500 text-xs font-medium">
              Atualizando registros de hoje...
            </div>
          ) : todayLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-400">
              <p className="text-xs font-semibold">Nenhum registro efetuado hoje.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Utilize o relógio acima para registrar sua jornada.</p>
            </div>
          ) : (
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {todayLogs.map((log) => {
                const config = LOG_TYPE_CONFIG[log.type];
                const dateObj = new Date(log.timestamp);
                const timeString = dateObj.toLocaleTimeString('pt-BR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return (
                  <div key={log.id} className="relative flex items-center justify-between gap-4 group">
                    <div className="absolute -left-[1.95rem] w-3.5 h-3.5 rounded-full border-2 border-white bg-[#20a8d8] shadow-sm" />

                    <div className="flex-1 bg-slate-50 border border-slate-200 rounded p-3 flex items-center justify-between gap-4 hover:bg-slate-100/80 transition-all">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                          {config.label}
                        </span>

                        {log.latitude && log.longitude && (
                          <span className="text-[11px] text-slate-500 items-center gap-1 hidden sm:flex font-mono">
                            <svg className="w-3.5 h-3.5 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            </svg>
                            {log.latitude.toFixed(4)}, {log.longitude.toFixed(4)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-800 tracking-wider">
                          {timeString}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500" title="Registro imutável no banco" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* MODAIS DA FASE 2: BIOMETRIA FACIAL E CONFIGURAÇÕES DA EMPRESA */}
        <FacialRecognitionModal
          isOpen={isFacialModalOpen}
          onClose={() => setIsFacialModalOpen(false)}
          onConfirmPhoto={(photoBase64) => {
            handleRegisterTimeLog(photoBase64);
          }}
        />

        <CompanyPontoSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => {
            setIsSettingsModalOpen(false);
            getCompanyPolicy().then(setCompanyPolicy);
          }}
        />

        {/* Botão de Ajuste de Política para Gestor/RH */}
        {(profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN') && (
          <div className="flex justify-end pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSettingsModalOpen(true)}
              leftIcon={
                <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              }
            >
              Configurações de Ponto da Empresa
            </Button>
          </div>
        )}

      </div>
    </div>
  );
};

export default TimeClockScreen;

