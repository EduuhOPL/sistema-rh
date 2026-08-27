import React from 'react';
import { Card } from '../ui/Card';
import { Sliders } from 'lucide-react';
import { AutomationsFormData } from './types';

interface AutomationsTabProps {
  automationsForm: AutomationsFormData;
  onChange: (form: AutomationsFormData) => void;
}

export const AutomationsTab: React.FC<AutomationsTabProps> = ({ automationsForm, onChange }) => (
  <div className="space-y-6">
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Sliders className="w-4 h-4 text-warn" />
          <span>Regras de Notificação e Disparos Automáticos</span>
        </h2>
      </div>

      <div className="space-y-3 text-xs">
        <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between">
          <div>
            <span className="font-semibold text-ink block">Alertar Gestor sobre Excesso de Horas Extras</span>
            <span className="text-ink-muted text-[11px]">Notifica quando um colaborador excede 2h extras no dia.</span>
          </div>
          <input
            type="checkbox"
            checked={automationsForm.alertManagerOvertime}
            onChange={(e) => onChange({ ...automationsForm, alertManagerOvertime: e.target.checked })}
            className="w-4 h-4 text-accent rounded focus:ring-accent"
          />
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl flex items-center justify-between">
          <div>
            <span className="font-semibold text-ink block">Notificar Faltas Não Justificadas</span>
            <span className="text-ink-muted text-[11px]">Envia aviso ao RH para ausências sem marcação.</span>
          </div>
          <input
            type="checkbox"
            checked={automationsForm.alertUnjustifiedAbsence}
            onChange={(e) => onChange({ ...automationsForm, alertUnjustifiedAbsence: e.target.checked })}
            className="w-4 h-4 text-accent rounded focus:ring-accent"
          />
        </div>
      </div>
    </Card>
  </div>
);
