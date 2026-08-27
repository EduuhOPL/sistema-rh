import React from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { Badge, PageHeader } from '../ui';

interface TimeClockHeaderProps {
  isOffline: boolean;
}

export const TimeClockHeader: React.FC<TimeClockHeaderProps> = ({ isOffline }) => (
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
);
