import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Badge, Card } from '../ui';
import { SignedTimeLog } from '../../lib/crypto/pontoSignatureService';

interface ReceiptCardProps {
  receipt: SignedTimeLog;
  employeeName?: string;
}

export const ReceiptCard: React.FC<ReceiptCardProps> = ({ receipt, employeeName }) => {
  const isServerSigned = receipt.alg === 'SHA-256-SERVER';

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
          <span className="font-bold text-ink">{employeeName}</span>
        </div>
        <div className="flex justify-between text-ink-muted">
          <span>Horário:</span>
          <span className="font-bold text-ink tabular-nums">{new Date(receipt.timestamp).toLocaleString('pt-BR')}</span>
        </div>
        <div className="flex justify-between text-ink-muted">
          <span>Dispositivo:</span>
          <span className="text-accent font-semibold">{receipt.device_info}</span>
        </div>
        <div className="pt-1.5 border-t border-line text-[10px] break-all text-ink-faint">
          <span className="text-ink-muted font-bold block">
            Assinatura Digital ({isServerSigned ? 'SHA-256 assinado no servidor' : 'SHA-256 local, ainda não oficializado'}):
          </span>
          {receipt.signature_hash}
        </div>
      </div>
    </Card>
  );
};
