import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Contrast, HelpCircle, MousePointerClick, Sparkles, Type } from 'lucide-react';
import { AppTheme, FontSizeScale } from '../../store/useUIStore';

interface AccessibilityTabProps {
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  fontSizeScale: FontSizeScale;
  onFontSizeScaleChange: (scale: FontSizeScale) => void;
  onRestartTour: () => void;
}

export const AccessibilityTab: React.FC<AccessibilityTabProps> = ({
  theme,
  onThemeChange,
  fontSizeScale,
  onFontSizeScaleChange,
  onRestartTour,
}) => (
  <div className="space-y-6 animate-fadeIn">
    {/* Card 1: Contraste & Tema */}
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Contrast className="w-4 h-4 text-accent" />
          <span>Modo Visual & Contraste WCAG 2.1</span>
        </h2>
        <p className="text-xs text-ink-muted font-normal mt-0.5">
          Ajuste os níveis de contraste para conformidade com padrões internacionais de acessibilidade (Critério 1.4.3).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          onClick={() => onThemeChange('light')}
          className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
            theme === 'light' ? 'border-accent bg-accent-soft text-ink ring-2 ring-accent/20' : 'border-line bg-app-surface hover:bg-app-raised'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-xs">Padrão Corporativo Claro</span>
            {theme === 'light' && <Badge variant="info" size="sm">Ativo</Badge>}
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Paleta equilibrada com alto índice de legibilidade para uso diário contínuo em escritório.
          </p>
        </div>

        <div
          onClick={() => onThemeChange('high-contrast')}
          className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
            theme === 'high-contrast' ? 'border-accent bg-accent-soft text-ink ring-2 ring-accent/20' : 'border-line bg-app-surface hover:bg-app-raised'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-xs">Alto Contraste (WCAG AAA)</span>
            {theme === 'high-contrast' && <Badge variant="warning" size="sm">Ativo</Badge>}
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Realce de bordas pretas e elementos acentuados para baixa visão ou ambientes de alta luminosidade.
          </p>
        </div>
      </div>
    </Card>

    {/* Card 2: Escala Tipográfica */}
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Type className="w-4 h-4 text-accent" />
          <span>Escala Tipográfica & Tamanho do Texto</span>
        </h2>
        <p className="text-xs text-ink-muted font-normal mt-0.5">
          Ajuste a proporção de fontes do sistema sem quebrar os layouts tabulares e numéricos.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onFontSizeScaleChange('normal')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            fontSizeScale === 'normal' ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20' : 'border-line bg-app-surface hover:bg-app-raised text-ink'
          }`}
        >
          <span className="text-xs block">Tamanho Padrão (100%)</span>
          <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Escala nativa do Grid RH</span>
        </button>

        <button
          type="button"
          onClick={() => onFontSizeScaleChange('large')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            fontSizeScale === 'large' ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20' : 'border-line bg-app-surface hover:bg-app-raised text-ink'
          }`}
        >
          <span className="text-sm block">Grande (+15%)</span>
          <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Conforto visual aprimorado</span>
        </button>

        <button
          type="button"
          onClick={() => onFontSizeScaleChange('extra-large')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            fontSizeScale === 'extra-large' ? 'border-accent bg-accent-soft text-ink font-bold ring-2 ring-accent/20' : 'border-line bg-app-surface hover:bg-app-raised text-ink'
          }`}
        >
          <span className="text-base block">Extra Grande (+30%)</span>
          <span className="text-[10px] text-ink-muted mt-0.5 block font-normal">Máxima legibilidade</span>
        </button>
      </div>
    </Card>

    {/* Card 3: Navegação por Teclado e Recursos de Inclusão */}
    <Card className="p-6 space-y-6">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <MousePointerClick className="w-4 h-4 text-accent" />
          <span>Navegação Assistiva & Atalhos Globais</span>
        </h2>
        <p className="text-xs text-ink-muted font-normal mt-0.5">
          Suporte nativo a leitores de tela (NVDA/JAWS/TalkBack) e navegação integral por teclado.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink">Busca Global</span>
            <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">⌘K ou Ctrl+K</kbd>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Abre a command palette para busca instantânea de colaboradores e telas.
          </p>
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink">Foco Sequencial</span>
            <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">Tab / Shift+Tab</kbd>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Percorre formulários, tabelas e botões com anel visual de alto contraste.
          </p>
        </div>

        <div className="p-4 bg-app-raised border border-line rounded-xl space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-ink">Fechar Janelas</span>
            <kbd className="font-mono text-[10px] bg-app-surface px-1.5 py-0.5 rounded border border-line">Esc</kbd>
          </div>
          <p className="text-[11px] text-ink-muted leading-relaxed">
            Fecha qualquer modal, gaveta ou caixa de confirmação aberta.
          </p>
        </div>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-line">
        <div className="flex items-center gap-2 text-xs text-ink-muted">
          <Sparkles className="w-4 h-4 text-warn flex-shrink-0" />
          <span>Deseja rever o guia interativo de boas-vindas?</span>
        </div>
        <Button variant="outline" size="sm" onClick={onRestartTour} leftIcon={<HelpCircle className="w-3.5 h-3.5 text-accent" />}>
          Reiniciar Tour Guiado do Sistema
        </Button>
      </div>
    </Card>
  </div>
);
