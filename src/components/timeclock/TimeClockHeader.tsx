import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { Badge, PageHeader } from '../ui';

interface TimeClockHeaderProps {
  isOffline: boolean;
}

export const TimeClockHeader: React.FC<TimeClockHeaderProps> = ({ isOffline }) => (
  <PageHeader
    title="Controle de Ponto Eletrônico REP-P"
    subtitle="Autenticação por posse do dispositivo + PIN de segurança + localização opcional com consentimento (Portaria 671 MTP)"
    badge={<Badge variant="info" size="sm">Portaria 671</Badge>}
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
);
