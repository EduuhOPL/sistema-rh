import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ShieldCheck } from 'lucide-react';

export const PermissionsTab: React.FC = () => (
  <div className="space-y-6">
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-accent" />
          <span>Matriz de Controle de Acesso Baseado em Papéis (RBAC)</span>
        </h2>
      </div>

      <div className="space-y-3 text-xs">
        <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
          <div>
            <span className="font-semibold text-ink block">Administrador de RH (RH_ADMIN)</span>
            <span className="text-ink-muted text-[11px]">Acesso irrestrito a configurações, ponto, folhas e LGPD.</span>
          </div>
          <Badge variant="success" size="sm">Acesso Total</Badge>
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
          <div>
            <span className="font-semibold text-ink block">Gestor de Equipe (GESTOR)</span>
            <span className="text-ink-muted text-[11px]">Aprovações de atestados e ponto dos liderados diretos.</span>
          </div>
          <Badge variant="info" size="sm">Acesso de Liderança</Badge>
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl flex justify-between items-center">
          <div>
            <span className="font-semibold text-ink block">Colaborador (COLABORADOR)</span>
            <span className="text-ink-muted text-[11px]">Batida de ponto, espelho pessoal e envio de atestados.</span>
          </div>
          <Badge variant="neutral" size="sm">Acesso Pessoal</Badge>
        </div>
      </div>
    </Card>
  </div>
);
