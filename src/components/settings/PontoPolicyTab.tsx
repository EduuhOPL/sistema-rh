import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Camera, Clock, MapPin, WifiOff } from 'lucide-react';
import { PontoPolicyFormData } from './types';

interface PontoPolicyTabProps {
  pontoForm: PontoPolicyFormData;
  onChange: (form: PontoPolicyFormData) => void;
}

const ToggleSwitch: React.FC<{ checked: boolean; onToggle: () => void }> = ({ checked, onToggle }) => (
  <button
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className={`w-11 h-6 rounded-full transition-colors relative focus:outline-none ${checked ? 'bg-ok' : 'bg-line-strong'}`}
  >
    <span className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform shadow-sm ${checked ? 'left-6' : 'left-1'}`} />
  </button>
);

export const PontoPolicyTab: React.FC<PontoPolicyTabProps> = ({ pontoForm, onChange }) => (
  <div className="space-y-6">
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Clock className="w-4 h-4 text-ok" />
          <span>Regras e Travas de Marcação de Ponto (Portaria 671 MTP)</span>
        </h2>
        <p className="text-xs text-ink-muted font-normal mt-0.5">
          Defina quais tecnologias e tolerâncias a empresa exigirá nas batidas dos colaboradores.
        </p>
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-accent-soft text-accent rounded-xl border border-accent/20">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-ink text-xs block">Exigir Geolocalização via GPS nas Batidas</span>
              <p className="text-[11px] text-ink-muted font-normal">
                Valida as coordenadas geográficas exatas no momento da marcação de ponto.
              </p>
            </div>
          </div>
          <ToggleSwitch checked={pontoForm.requireGps} onToggle={() => onChange({ ...pontoForm, requireGps: !pontoForm.requireGps })} />
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-accent-soft text-accent rounded-xl border border-accent/20">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-ink text-xs block">Ativar Biometria Facial com Validação de Vivacidade</span>
                <Badge variant="neutral" size="sm" className="text-[9px]">
                  Opção Corporativa
                </Badge>
              </div>
              <p className="text-[11px] text-ink-muted font-normal">
                Reconhecimento facial via câmera com detecção contra fotos estáticas.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={pontoForm.requireFacialRecognition}
            onToggle={() => onChange({ ...pontoForm, requireFacialRecognition: !pontoForm.requireFacialRecognition })}
          />
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-ok-soft text-ok rounded-xl border border-ok/20">
              <WifiOff className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-ink text-xs block">Permitir Registro de Ponto Offline</span>
              <p className="text-[11px] text-ink-muted font-normal">
                Armazena a batida criptografada no dispositivo e sincroniza ao reconectar à internet.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={pontoForm.allowOfflineClockIn}
            onToggle={() => onChange({ ...pontoForm, allowOfflineClockIn: !pontoForm.allowOfflineClockIn })}
          />
        </div>
      </div>
    </Card>

    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink">Tolerâncias e Regras do Banco de Horas</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        <div>
          <label className="block font-medium text-ink mb-1">Tolerância Geral de Entrada e Saída (Minutos)</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              max="30"
              value={pontoForm.toleranceMinutes}
              onChange={(e) => onChange({ ...pontoForm, toleranceMinutes: parseInt(e.target.value) || 0 })}
              className="w-32 bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink font-mono focus:outline-none focus:border-accent"
            />
            <span className="text-ink-muted font-mono text-xs">minutos (Art. 58 CLT)</span>
          </div>
        </div>

        <div>
          <label className="block font-medium text-ink mb-1">Período de Fechamento do Banco de Horas</label>
          <select
            value={pontoForm.bancoHorasRule}
            onChange={(e) => onChange({ ...pontoForm, bancoHorasRule: e.target.value })}
            className="w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
          >
            <option value="SEMANAL">Semanal (Compensação na mesma semana)</option>
            <option value="MENSAL">Mensal (Fechamento no 1º dia útil do mês)</option>
            <option value="SEMESTRAL">Semestral (Acordo Individual / Coletivo)</option>
            <option value="ANUAL">Anual (Convenção Coletiva de Trabalho)</option>
          </select>
        </div>
      </div>
    </Card>
  </div>
);
