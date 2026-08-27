import React from 'react';
import { Smartphone } from 'lucide-react';
import { Badge, Card } from '../ui';
import { DeviceInfo } from '../../lib/security/deviceFingerprintService';

interface DeviceTrustCardProps {
  deviceInfo: DeviceInfo;
  isDeviceTrusted: boolean;
}

export const DeviceTrustCard: React.FC<DeviceTrustCardProps> = ({ deviceInfo, isDeviceTrusted }) => (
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
);
