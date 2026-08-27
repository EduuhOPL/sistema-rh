import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Check, Copy, Eye, EyeOff, KeyRound, Plug, RefreshCw } from 'lucide-react';

interface IntegrationsTabProps {
  apiKey: string;
  showApiKey: boolean;
  onToggleShowApiKey: () => void;
  copiedToken: boolean;
  onCopyApiKey: () => void;
  onGenerateNewApiKey: () => void;
}

export const IntegrationsTab: React.FC<IntegrationsTabProps> = ({
  apiKey,
  showApiKey,
  onToggleShowApiKey,
  copiedToken,
  onCopyApiKey,
  onGenerateNewApiKey,
}) => (
  <div className="space-y-6">
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Plug className="w-4 h-4 text-accent" />
          <span>Integrações com Sistemas de Folha e Comunicação</span>
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink text-xs">Folha de Pagamento</span>
            <Badge variant="success" size="sm">Conectado</Badge>
          </div>
          <p className="text-[11px] text-ink-muted font-mono">TOTVS Protheus / Senior</p>
          <p className="text-[10px] text-ink-faint">Última sincronização: Há 15 min</p>
        </div>

        <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink text-xs">Slack Corporate</span>
            <Badge variant="success" size="sm">Conectado</Badge>
          </div>
          <p className="text-[11px] text-ink-muted font-mono">#rh-alertas-ponto</p>
          <p className="text-[10px] text-ink-faint">Notificações ativas</p>
        </div>

        <div className="p-4 bg-app-surface border border-line rounded-xl space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink text-xs">Webhooks Personalizados</span>
            <Badge variant="info" size="sm">2 Ativos</Badge>
          </div>
          <p className="text-[11px] text-ink-muted font-mono">https://api.empresa.com</p>
          <p className="text-[10px] text-ink-faint">Eventos de batida de ponto</p>
        </div>
      </div>
    </Card>

    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-warn" />
          <span>Chaves de Autenticação de API (API Keys)</span>
        </h2>
        <p className="text-xs text-ink-muted font-normal mt-0.5">
          Utilize este token Bearer para autenticar requisições REST da sua empresa.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">Token de Produção (Live Key)</label>

          <div className="flex items-center gap-2">
            <div className="flex-1 bg-nav-bg text-nav-text border border-nav-line rounded-xl px-3.5 py-2.5 font-mono text-xs flex items-center justify-between shadow-sm">
              <span>{showApiKey ? apiKey : '••••••••••••••••••••••••••••••••••••••••'}</span>
              <button
                onClick={onToggleShowApiKey}
                className="text-nav-text hover:text-white transition-colors"
                title={showApiKey ? 'Ocultar Token' : 'Exibir Token'}
              >
                {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <Button
              variant="outline"
              size="md"
              onClick={onCopyApiKey}
              leftIcon={copiedToken ? <Check className="w-4 h-4 text-ok" /> : <Copy className="w-4 h-4" />}
            >
              {copiedToken ? 'Copiado!' : 'Copiar'}
            </Button>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button onClick={onGenerateNewApiKey} className="text-xs font-semibold text-crit hover:underline flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Regerar Nova Chave de API</span>
          </button>
        </div>
      </div>
    </Card>
  </div>
);
