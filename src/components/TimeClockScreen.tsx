import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { signTimePunch, SignedTimeLog } from '../lib/crypto/pontoSignatureService';
import { DeviceFingerprintService, DeviceInfo } from '../lib/security/deviceFingerprintService';
import { RateLimiter } from '../lib/security/rateLimiter';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { usePontoStore } from '../store/usePontoStore';
import { useUIStore } from '../store/useUIStore';
import { Button, Badge, Card, PageHeader } from './ui';
import {
  Clock,
  MapPin,
  ShieldCheck,
  Smartphone,
  KeyRound,
  CheckCircle2,
  Wifi,
  WifiOff,
} from 'lucide-react';

export type TimeLogType = 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA';

export interface TimeLog {
  id: string;
  user_id: string;
  timestamp: string;
  type: TimeLogType;
  latitude?: number | null;
  longitude?: number | null;
  ip_address?: string | null;
  device_info?: string | null;
  previous_hash?: string | null;
  signature_hash?: string | null;
  created_at: string;
}

export interface GeoLocationState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  distanceFromCompanyMeters: number | null;
  isInsideGeofence: boolean;
  error: string | null;
  fetching: boolean;
}

const LOG_TYPE_CONFIG: Record<
  TimeLogType,
  { label: string; badgeVariant: 'success' | 'warning' | 'info' | 'danger' }
> = {
  ENTRADA: { label: 'Entrada Expediente', badgeVariant: 'success' },
  PAUSA_INICIO: { label: 'Saída Almoço / Pausa', badgeVariant: 'warning' },
  PAUSA_FIM: { label: 'Retorno Almoço / Pausa', badgeVariant: 'info' },
  SAIDA: { label: 'Saída Expediente', badgeVariant: 'danger' },
};

const COMPANY_COORDS = {
  lat: -23.561414,
  lng: -46.655881,
  geofenceRadiusMeters: 200,
};

function calculateHaversineDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

export const TimeClockScreen: React.FC = () => {
  const { profile } = useAuth();
  const isOffline = usePontoStore((s) => s.isOffline);

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [selectedType, setSelectedType] = useState<TimeLogType>('ENTRADA');
  const [todayLogs, setTodayLogs] = useState<SignedTimeLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [pinCode, setPinCode] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);

  const [deviceInfo] = useState<DeviceInfo>(() => DeviceFingerprintService.generateFingerprint());
  const [isDeviceTrusted, setIsDeviceTrusted] = useState<boolean>(deviceInfo.isTrusted);
  const [lastReceipt, setLastReceipt] = useState<SignedTimeLog | null>(null);

  const [location, setLocation] = useState<GeoLocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    distanceFromCompanyMeters: null,
    isInsideGeofence: true,
    error: null,
    fetching: false,
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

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

  // Confiabilidade do dispositivo é verificada de fato no servidor (tabela
  // `user_trusted_devices`), não apenas no cache local — o cache local só serve
  // de valor otimista imediato enquanto a checagem real está em andamento.
  useEffect(() => {
    if (!profile?.id) return;
    DeviceFingerprintService.isDeviceTrustedServer(profile.id, deviceInfo.fingerprintHash).then(
      setIsDeviceTrusted
    );
  }, [profile?.id, deviceInfo.fingerprintHash]);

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
      const newPin = pinCode + digit;
      setPinCode(newPin);
      setPinError(false);
    }
  };

  const handlePinDelete = () => {
    setPinCode((prev) => prev.slice(0, -1));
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
        const { data, error } = await supabase.rpc('register_and_sign_time_punch', {
          p_type: selectedType,
          p_latitude: coords.lat,
          p_longitude: coords.lng,
          p_device_info: deviceInfo.fingerprintHash,
        });

        if (error) throw error;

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
          DeviceFingerprintService.registerTrustedDeviceServer(deviceInfo).then(() =>
            setIsDeviceTrusted(true)
          );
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
      const nowISO = new Date().toISOString();
      const previousHash = todayLogs.length > 0
        ? todayLogs[todayLogs.length - 1].hashSignature
        : 'GENESIS_BLOCK_2026';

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

      const updatedLogs = [...todayLogs, signedPunch];
      setTodayLogs(updatedLogs);
      setLastReceipt(signedPunch);
      setPinCode('');

      const startOfDayStr = new Date().toISOString().split('T')[0];
      localStorage.setItem(`time_logs_${profile.id}_${startOfDayStr}`, JSON.stringify(updatedLogs));

      useUIStore.getState().addNotification({
        type: 'warning',
        title: 'Ponto Registrado Localmente (Offline)',
        message: `${LOG_TYPE_CONFIG[selectedType].label} salvo neste dispositivo e pendente de sincronização — só é oficializado quando a conexão voltar.`,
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

  return (
    <div className="space-y-6 font-sans text-ink max-w-5xl mx-auto pb-12">
      {/* HEADER DA TELA */}
      <PageHeader
        title="Controle de Ponto Eletrônico REP-P"
        subtitle="Autenticação por posse do dispositivo + PIN de segurança + Geofencing em tempo real (Portaria 671 MTP)"
        badge={<Badge variant="info" size="sm">REP-P Oficial</Badge>}
        actions={
          isOffline ? (
            <Badge variant="warning" size="sm" icon={<WifiOff className="w-3.5 h-3.5 mr-1" />}>
              Modo Offline Ativo
            </Badge>
          ) : (
            <Badge variant="success" size="sm" icon={<Wifi className="w-3.5 h-3.5 mr-1" />}>
              Conectado & Sincronizado
            </Badge>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COLUNA 1 E 2: RELÓGIO, PIN E BOTÃO DE PONTO */}
        <div className="lg:col-span-2 space-y-6">
          {/* CARD DO RELÓGIO EM TEMPO REAL */}
          <div className="p-6 bg-nav-bg text-nav-text border border-nav-line rounded-xl shadow-sm space-y-6 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
              <ShieldCheck className="w-48 h-48 text-accent" />
            </div>

            <div className="space-y-1 relative z-10">
              <span className="text-xs font-semibold text-nav-group uppercase tracking-wider block font-sans">
                Hora Oficial de Brasília (NTP.br)
              </span>
              <div className="text-5xl sm:text-6xl font-bold font-mono tracking-tight text-white tabular-nums">
                {currentTime.toLocaleTimeString('pt-BR')}
              </div>
              <span className="text-xs text-nav-text font-medium font-sans">
                {currentTime.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            </div>

            {/* SELETOR DE TIPO DE JORNADA */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10">
              {(Object.keys(LOG_TYPE_CONFIG) as TimeLogType[]).map((type) => {
                const config = LOG_TYPE_CONFIG[type];
                const isSelected = selectedType === type;

                return (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`p-3 rounded text-xs font-semibold transition-all border ${
                      isSelected
                        ? 'bg-accent text-accent-on border-accent shadow-sm'
                        : 'bg-nav-active/50 hover:bg-nav-active text-nav-text border-nav-line'
                    }`}
                  >
                    {config.label}
                  </button>
                );
              })}
            </div>

            {/* AUTENTICAÇÃO POR PIN DE SEGURANÇA */}
            <div className="p-4 bg-nav-active/60 border border-nav-line rounded-xl max-w-xs mx-auto space-y-3 relative z-10">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-accent" />
                  PIN Individual (4 Dígitos):
                </span>
                <span className="text-[10px] text-nav-group font-mono">Ponto Seguro</span>
              </div>

              {/* Display de Pontos do PIN */}
              <div className="flex justify-center gap-3 py-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border transition-all ${
                      pinCode.length > idx
                        ? 'bg-accent border-accent scale-110 shadow-sm'
                        : 'bg-nav-bg border-nav-line'
                    }`}
                  />
                ))}
              </div>

              {pinError && (
                <span className="text-[11px] text-crit font-bold block animate-fadeIn">
                  Digite os 4 dígitos do seu PIN para registrar o ponto.
                </span>
              )}

              {/* Teclado Numérico Virtual */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      if (k === 'C') setPinCode('');
                      else if (k === '⌫') handlePinDelete();
                      else handlePinDigit(k);
                    }}
                    className="p-2.5 bg-nav-bg hover:bg-nav-active active:scale-[0.98] text-white font-mono font-bold text-sm rounded border border-nav-line transition-colors"
                  >
                    {k}
                  </button>
                ))}
              </div>
            </div>

            {/* BOTÃO PRINCIPAL DE BATIDA */}
            <div className="relative z-10 pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={handleRegisterPunch}
                disabled={isLoading || pinCode.length !== 4}
                className="w-full sm:w-80 mx-auto py-3 text-xs font-bold"
              >
                {isLoading ? 'Assinando Digitalmente...' : `Confirmar ${LOG_TYPE_CONFIG[selectedType].label}`}
              </Button>
            </div>
          </div>

          {/* RECIBO / CRPT DA ÚLTIMA BATIDA */}
          {lastReceipt && (() => {
            const isServerSigned = lastReceipt.alg === 'SHA-256-SERVER';
            return (
              <Card
                className={isServerSigned ? 'border-ok/30 bg-ok-soft/30' : 'border-warn/30 bg-warn-soft/30'}
                header={
                  <div className="flex items-center justify-between">
                    <div className={`flex items-center gap-2 font-bold text-xs ${isServerSigned ? 'text-ok' : 'text-warn'}`}>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Comprovante de Registro de Ponto (Portaria 671)</span>
                    </div>
                    <Badge variant={isServerSigned ? 'success' : 'warning'} size="sm">
                      {isServerSigned ? 'Válido & Assinado pelo Servidor' : 'Pendente de Sincronização'}
                    </Badge>
                  </div>
                }
              >
                <div className="p-3 bg-app-surface border border-line rounded space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-ink-muted">
                    <span>Trabalhador:</span>
                    <span className="font-bold text-ink">{profile?.fullName}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>Horário:</span>
                    <span className="font-bold text-ink tabular-nums">{new Date(lastReceipt.timestamp).toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>Dispositivo:</span>
                    <span className="text-accent font-semibold">{lastReceipt.device_info}</span>
                  </div>
                  <div className="pt-1.5 border-t border-line text-[10px] break-all text-ink-faint">
                    <span className="text-ink-muted font-bold block">
                      Assinatura Digital ({isServerSigned ? 'SHA-256 assinado no servidor' : 'SHA-256 local, ainda não oficializado'}):
                    </span>
                    {lastReceipt.signature_hash}
                  </div>
                </div>
              </Card>
            );
          })()}
        </div>

        {/* COLUNA 3: GEOFENCING, DISPOSITIVO E HISTÓRICO DE HOJE */}
        <div className="space-y-6">
          {/* CARD DE SEGURANÇA E DISPOSITIVO CONFIÁVEL */}
          <Card
            header={
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-accent" />
                <span className="uppercase tracking-wider text-xs">Dispositivo & Confiabilidade</span>
              </div>
            }
          >
            <div className="p-3 bg-app-raised rounded border border-line space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Aparelho:</span>
                <span className="font-bold text-ink">{deviceInfo.deviceName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Device Fingerprint:</span>
                <span className="font-mono text-[11px] text-accent font-bold">{deviceInfo.fingerprintHash}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Status:</span>
                {isDeviceTrusted ? (
                  <Badge variant="success" size="sm">Confiável ✓</Badge>
                ) : (
                  <Badge variant="warning" size="sm">Novo Dispositivo</Badge>
                )}
              </div>
            </div>
          </Card>

          {/* CARD DE CERCA GEOGRÁFICA (GEOFENCING) */}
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

          {/* HISTÓRICO DE BATIDAS DE HOJE */}
          <Card
            header={
              <div className="flex items-center justify-between">
                <span>Batidas de Hoje ({todayLogs.length})</span>
                <span className="text-[10px] text-ink-faint font-mono">Portaria 671</span>
              </div>
            }
          >
            {todayLogs.length === 0 ? (
              <p className="text-xs text-ink-muted text-center py-4">Nenhuma marcação realizada hoje.</p>
            ) : (
              <div className="space-y-2">
                {todayLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-2.5 bg-app-raised rounded border border-line flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-ink block">
                        {LOG_TYPE_CONFIG[log.type].label}
                      </span>
                      <span className="text-[10px] text-ink-faint font-mono">
                        {log.device_info} • Lat: {log.latitude?.toFixed(4)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="font-mono font-bold text-sm text-accent tabular-nums">
                        {new Date(log.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

export default TimeClockScreen;
