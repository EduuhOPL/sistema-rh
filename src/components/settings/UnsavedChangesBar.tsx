import React from 'react';
import { Button } from '../ui/Button';
import { AlertTriangle, RotateCcw, Save } from 'lucide-react';

interface UnsavedChangesBarProps {
  onDiscard: () => void;
  onSave: () => void;
  isSaving?: boolean;
}

export const UnsavedChangesBar: React.FC<UnsavedChangesBarProps> = ({ onDiscard, onSave, isSaving = false }) => (
  <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-nav-bg text-nav-text px-6 py-3 rounded-2xl shadow-xl border border-nav-line flex items-center gap-6 animate-fadeIn">
    <div className="flex items-center gap-2.5 text-xs font-medium">
      <AlertTriangle className="w-4 h-4 text-warn flex-shrink-0" />
      <span>Você possui alterações não salvas nas configurações.</span>
    </div>

    <div className="flex items-center gap-3">
      <Button variant="outline" size="sm" onClick={onDiscard} className="text-white border-nav-line hover:bg-nav-active">
        <RotateCcw className="w-3.5 h-3.5 mr-1" />
        Descartar
      </Button>

      <Button variant="success" size="sm" onClick={onSave} disabled={isSaving} leftIcon={<Save className="w-3.5 h-3.5" />}>
        {isSaving ? 'Salvando...' : 'Salvar Alterações'}
      </Button>
    </div>
  </div>
);
