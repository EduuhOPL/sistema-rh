import React from 'react';
import { m } from 'motion/react';
import { ShieldCheck, KeyRound } from 'lucide-react';
import { Button } from '../ui';
import { TimeLogType } from './types';
import { LOG_TYPE_CONFIG } from './constants';

interface ClockPunchCardProps {
  currentTime: Date;
  /** true quando o relógio foi alinhado ao horário do servidor. */
  clockSynced: boolean;
  isOffline: boolean;
  selectedType: TimeLogType;
  onSelectType: (type: TimeLogType) => void;
  pinCode: string;
  pinError: boolean;
  isLoading: boolean;
  onPinDigit: (digit: string) => void;
  onPinDelete: () => void;
  onPinClear: () => void;
  onRegisterPunch: () => void;
}

const PIN_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

const CLOCK_TZ = 'America/Sao_Paulo';

/** Diz a verdade sobre a origem do horário mostrado. */
export const clockLabel = (synced: boolean, offline: boolean): string => {
  if (!synced) return 'Relógio do aparelho • o horário do registro é o do servidor';
  return offline ? 'Horário de Brasília • estimado, sem conexão' : 'Horário de Brasília • sincronizado com o servidor';
};

export const ClockPunchCard: React.FC<ClockPunchCardProps> = ({
  currentTime,
  clockSynced,
  isOffline,
  selectedType,
  onSelectType,
  pinCode,
  pinError,
  isLoading,
  onPinDigit,
  onPinDelete,
  onPinClear,
  onRegisterPunch,
}) => (
  <div className="p-6 sm:p-8 bg-nav-bg text-nav-text border border-nav-line rounded-xl shadow-md space-y-6 text-center relative overflow-hidden">
    <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
      <ShieldCheck className="w-56 h-56 text-accent" />
    </div>

    {/* CABEÇALHO DO RELÓGIO & NTP */}
    <div className="space-y-1 relative z-10">
      <div className="flex items-center justify-center gap-2">
        <span className="w-2 h-2 rounded-full bg-ok animate-pulse" />
        <span className="text-[11px] font-mono uppercase tracking-widest text-nav-group">
          {clockLabel(clockSynced, isOffline)}
        </span>
      </div>
      <div className="text-5xl sm:text-7xl font-bold font-mono tracking-tight text-white tabular-nums py-1 select-none">
        {currentTime.toLocaleTimeString('pt-BR', clockSynced ? { timeZone: CLOCK_TZ } : undefined)}
      </div>
      <span className="text-xs text-nav-text font-medium font-sans">
        {currentTime.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', ...(clockSynced ? { timeZone: CLOCK_TZ } : {}) })}
      </span>
    </div>

    {/* SELETOR DE TIPO DE JORNADA */}
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 relative z-10 max-w-xl mx-auto">
      {(Object.keys(LOG_TYPE_CONFIG) as TimeLogType[]).map((type) => {
        const config = LOG_TYPE_CONFIG[type];
        const isSelected = selectedType === type;

        return (
          <m.button
            key={type}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onSelectType(type)}
            className={`p-3 rounded text-xs font-semibold transition-colors border select-none ${
              isSelected
                ? 'bg-accent text-white border-accent shadow-glow'
                : 'bg-nav-active/60 hover:bg-nav-active text-nav-text border-nav-line'
            }`}
          >
            {config.label}
          </m.button>
        );
      })}
    </div>

    {/* AUTENTICAÇÃO POR PIN DE SEGURANÇA */}
    <div className="p-4 bg-nav-active/70 border border-nav-line rounded-xl max-w-xs mx-auto space-y-3 relative z-10 shadow-xs">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-white flex items-center gap-1.5 font-sans">
          <KeyRound className="w-3.5 h-3.5 text-accent" />
          PIN Individual:
        </span>
        <span className="text-[10px] text-nav-group font-mono uppercase">4 Dígitos</span>
      </div>

      <div className="flex justify-center gap-3.5 py-2">
        {[0, 1, 2, 3].map((idx) => (
          <m.div
            key={idx}
            animate={{ scale: pinCode.length > idx ? [1, 1.25, 1.1] : 1 }}
            transition={{ duration: 0.15 }}
            className={`w-3.5 h-3.5 rounded-full border transition-colors ${
              pinCode.length > idx ? 'bg-accent border-accent shadow-xs' : 'bg-nav-bg border-nav-line'
            }`}
          />
        ))}
      </div>

      {pinError && (
        <m.span
          initial={{ opacity: 0, y: -2 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-[11px] text-crit font-bold block font-sans"
        >
          Digite os 4 dígitos do seu PIN para registrar o ponto.
        </m.span>
      )}

      <div className="grid grid-cols-3 gap-1.5 pt-1">
        {PIN_KEYS.map((k) => (
          <m.button
            key={k}
            type="button"
            whileHover={{ backgroundColor: '#1F2A3D' }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (k === 'C') onPinClear();
              else if (k === '⌫') onPinDelete();
              else onPinDigit(k);
            }}
            className="p-2.5 bg-nav-bg text-white font-mono font-bold text-sm rounded border border-nav-line select-none transition-colors"
          >
            {k}
          </m.button>
        ))}
      </div>
    </div>

    {/* BOTÃO DE CONFIRMAÇÃO COM EFEITO TÁTIL */}
    <div className="relative z-10 pt-2">
      <Button
        variant="primary"
        size="lg"
        onClick={onRegisterPunch}
        disabled={isLoading || pinCode.length !== 4}
        className="w-full sm:w-80 mx-auto py-3 text-xs font-bold shadow-md hover:shadow-lg transition-shadow"
      >
        {isLoading ? 'Assinando Digitalmente...' : `Confirmar ${LOG_TYPE_CONFIG[selectedType].label}`}
      </Button>
    </div>
  </div>
);
