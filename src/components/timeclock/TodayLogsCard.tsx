import React from 'react';
import { Card } from '../ui';
import { SignedTimeLog } from '../../lib/crypto/pontoSignatureService';
import { LOG_TYPE_CONFIG } from './constants';

interface TodayLogsCardProps {
  logs: SignedTimeLog[];
}

export const TodayLogsCard: React.FC<TodayLogsCardProps> = ({ logs }) => (
  <Card
    header={
      <div className="flex items-center justify-between">
        <span>Batidas de Hoje ({logs.length})</span>
        <span className="text-[10px] text-ink-faint font-mono">Portaria 671</span>
      </div>
    }
  >
    {logs.length === 0 ? (
      <p className="text-xs text-ink-muted text-center py-4">Nenhuma marcação realizada hoje.</p>
    ) : (
      <div className="space-y-2">
        {logs.map((log) => (
          <div key={log.id} className="p-2.5 bg-app-raised rounded border border-line flex items-center justify-between text-xs">
            <div>
              <span className="font-bold text-ink block">{LOG_TYPE_CONFIG[log.type].label}</span>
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
);
