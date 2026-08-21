import React from 'react';
import { useUIStore } from '../../store/useUIStore';
import { Eye, Contrast, Type, Sparkles, HelpCircle, X } from 'lucide-react';

export const AccessibilityControlBar: React.FC = () => {
  const {
    theme,
    fontSizeScale,
    reducedMotion,
    isAccessibilityBarOpen,
    setTheme,
    setFontSizeScale,
    setReducedMotion,
    toggleAccessibilityBar,
    toggleTour,
  } = useUIStore();

  if (!isAccessibilityBarOpen) return null;

  return (
    <aside
      aria-label="Barra de Recursos de Acessibilidade (WCAG 2.1)"
      className="bg-nav-bg text-white border-b border-nav-line px-4 py-2.5 shadow-md animate-fadeIn text-xs"
    >
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        {/* Título e Ícone */}
        <div className="flex items-center gap-2 font-bold text-warn">
          <Eye className="w-4 h-4" aria-hidden="true" />
          <span>Acessibilidade & Personalização Visual (WCAG 2.1 AA)</span>
        </div>

        {/* Controles de Tamanho de Fonte */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Ajuste de tamanho do texto">
          <Type className="w-3.5 h-3.5 text-nav-group" aria-hidden="true" />
          <span className="text-[11px] text-nav-text mr-1">Tamanho da Fonte:</span>
          
          <button
            type="button"
            onClick={() => setFontSizeScale('normal')}
            className={`px-2 py-1 rounded text-xs font-bold transition-all ${
              fontSizeScale === 'normal'
                ? 'bg-accent text-accent-on shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={fontSizeScale === 'normal'}
          >
            Padrão
          </button>

          <button
            type="button"
            onClick={() => setFontSizeScale('large')}
            className={`px-2 py-1 rounded text-xs font-bold transition-all ${
              fontSizeScale === 'large'
                ? 'bg-accent text-accent-on shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={fontSizeScale === 'large'}
          >
            Grande (+15%)
          </button>

          <button
            type="button"
            onClick={() => setFontSizeScale('extra-large')}
            className={`px-2 py-1 rounded text-xs font-bold transition-all ${
              fontSizeScale === 'extra-large'
                ? 'bg-accent text-accent-on shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={fontSizeScale === 'extra-large'}
          >
            Extra Grande (+30%)
          </button>
        </div>

        {/* Seletor de Contraste WCAG */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Seletor de contraste">
          <Contrast className="w-3.5 h-3.5 text-nav-group" aria-hidden="true" />
          <span className="text-[11px] text-nav-text mr-1">Contraste:</span>

          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
              theme === 'light'
                ? 'bg-accent text-accent-on shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={theme === 'light'}
          >
            <span>Padrão</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('high-contrast')}
            className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
              theme === 'high-contrast'
                ? 'bg-warn text-black border border-white shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={theme === 'high-contrast'}
          >
            <span>Alto Contraste</span>
          </button>
        </div>

        {/* Seletor de Redução de Movimento */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Ajuste de movimento e animações">
          <Sparkles className="w-3.5 h-3.5 text-nav-group" aria-hidden="true" />
          <span className="text-[11px] text-nav-text mr-1">Movimento:</span>

          <button
            type="button"
            onClick={() => setReducedMotion(false)}
            className={`px-2 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
              !reducedMotion
                ? 'bg-accent text-accent-on shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={!reducedMotion}
          >
            <span>Padrão</span>
          </button>

          <button
            type="button"
            onClick={() => setReducedMotion(true)}
            className={`px-2 py-1 rounded text-xs font-bold flex items-center gap-1 transition-all ${
              reducedMotion
                ? 'bg-warn text-black border border-white shadow-sm'
                : 'bg-nav-active text-nav-text hover:bg-nav-active/80'
            }`}
            aria-pressed={reducedMotion}
          >
            <span>Reduzido</span>
          </button>
        </div>

        {/* Tour e Fechar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleTour(true)}
            className="px-2.5 py-1 bg-accent hover:bg-accent-hover text-white rounded text-xs font-semibold flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Tour Guiado</span>
          </button>

          <button
            type="button"
            onClick={() => toggleAccessibilityBar(false)}
            aria-label="Fechar barra de acessibilidade"
            className="p-1 hover:bg-nav-active rounded text-nav-group hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
