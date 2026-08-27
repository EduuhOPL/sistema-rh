import React from 'react';
import { ShieldCheck, KeyRound } from 'lucide-react';
import { Button } from '../ui';
import { TimeLogType } from './types';
import { LOG_TYPE_CONFIG } from './constants';

interface ClockPunchCardProps {
  currentTime: Date;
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

export const ClockPunchCard: React.FC<ClockPunchCardProps> = ({
  currentTime,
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
            onClick={() => onSelectType(type)}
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

      <div className="flex justify-center gap-3 py-2">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`w-3.5 h-3.5 rounded-full border transition-all ${
              pinCode.length > idx ? 'bg-accent border-accent scale-110 shadow-sm' : 'bg-nav-bg border-nav-line'
            }`}
          />
        ))}
      </div>

      {pinError && (
        <span className="text-[11px] text-crit font-bold block animate-fadeIn">
          Digite os 4 dígitos do seu PIN para registrar o ponto.
        </span>
      )}

      <div className="grid grid-cols-3 gap-1.5 pt-1">
        {PIN_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              if (k === 'C') onPinClear();
              else if (k === '⌫') onPinDelete();
              else onPinDigit(k);
            }}
            className="p-2.5 bg-nav-bg hover:bg-nav-active active:scale-[0.98] text-white font-mono font-bold text-sm rounded border border-nav-line transition-colors"
          >
            {k}
          </button>
        ))}
      </div>
    </div>

    <div className="relative z-10 pt-2">
      <Button
        variant="primary"
        size="lg"
        onClick={onRegisterPunch}
        disabled={isLoading || pinCode.length !== 4}
        className="w-full sm:w-80 mx-auto py-3 text-xs font-bold"
      >
        {isLoading ? 'Assinando Digitalmente...' : `Confirmar ${LOG_TYPE_CONFIG[selectedType].label}`}
      </Button>
    </div>
  </div>
);
