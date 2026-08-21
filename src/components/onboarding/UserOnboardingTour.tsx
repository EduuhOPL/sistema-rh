import React, { useState } from 'react';
import { useUIStore } from '../../store/useUIStore';
import {
  Sparkles,
  Clock,
  DollarSign,
  Gift,
  Search,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  X,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../ui/Button';

interface TourStep {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  content: string;
  keyFeature: string;
  tip: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Bem-vindo(a) ao Grid RH!',
    subtitle: 'Sua plataforma integrada de Gestão de Pessoas e Departamento Pessoal.',
    icon: Sparkles,
    content:
      'Aqui você tem acesso a todo o seu histórico funcional, espelho e registro de ponto REP-P, holerites digitais e gestão de benefícios em um só lugar.',
    keyFeature: '100% em conformidade com CLT, Portaria 671/2021 do MTP e LGPD.',
    tip: 'Dica: Você pode reabrir este tour a qualquer momento através da Central de Ajuda no rodapé do menu lateral.',
  },
  {
    title: 'Registro de Ponto Seguro (REP-P)',
    subtitle: 'Marcação rápida e segura em conformidade com a Portaria 671.',
    icon: Clock,
    content:
      'Bata seu ponto com PIN individual de 4 dígitos, geolocalização em tempo real e assinatura digital SHA-256 encadeada. Funciona offline!',
    keyFeature: 'Cerca virtual inteligente e cálculo automático de saldo de horas.',
    tip: 'No espelho de ponto você visualiza atualizações em tempo real quando o gestor aprova um ajuste.',
  },
  {
    title: 'Folha de Pagamento & Holerite Digital',
    subtitle: 'Transparência total dos seus rendimentos e impostos.',
    icon: DollarSign,
    content:
      'Consulte seu contracheque digital mensal em formato A4, com detalhamento claro de INSS progressivo, IRRF, FGTS e informe de rendimentos.',
    keyFeature: 'Download do PDF oficial do holerite com 1 clique.',
    tip: 'Os eventos são transmitidos automaticamente ao eSocial (S-1200 / S-1210).',
  },
  {
    title: 'Benefícios & Gestão de Férias',
    subtitle: 'Tudo sobre seus vales, planos de saúde e descanso programado.',
    icon: Gift,
    content:
      'Consulte seus cartões de benefícios (VT, VR, Saúde, Odonto, Gympass) e solicite períodos de férias com simulação de abono pecuniário (10 dias).',
    keyFeature: 'Monitor de períodos aquisitivos com prevenção de Férias em Dobro (Art. 137 CLT).',
    tip: 'Você também pode acompanhar seu plano de carreira e cursos no LMS.',
  },
  {
    title: 'Busca Rápida com Command Palette (⌘K)',
    subtitle: 'Navegação instantânea para qualquer tela do sistema.',
    icon: Search,
    content:
      'Pressione ⌘K (ou Ctrl+K no Windows) no topo da tela para abrir a barra de comandos rápidos e pular diretamente para qualquer funcionalidade.',
    keyFeature: 'Acessível por teclado e compatível com leitores de tela.',
    tip: 'Experimente clicar em Buscar ⌘K no topo da tela agora mesmo!',
  },
];

export const UserOnboardingTour: React.FC = () => {
  const { isTourOpen, toggleTour } = useUIStore();
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);

  if (!isTourOpen) return null;

  const step = TOUR_STEPS[currentStepIndex];
  const isLastStep = currentStepIndex === TOUR_STEPS.length - 1;
  const isFirstStep = currentStepIndex === 0;

  const handleNext = () => {
    if (isLastStep) {
      localStorage.setItem('rh_user_tour_completed', 'true');
      toggleTour(false);
      setCurrentStepIndex(0);
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    localStorage.setItem('rh_user_tour_completed', 'true');
    toggleTour(false);
    setCurrentStepIndex(0);
  };

  const IconComponent = step.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm animate-fadeIn font-sans"
    >
      <div className="bg-app-surface rounded-2xl shadow-lg w-full max-w-lg overflow-hidden border border-line text-ink flex flex-col">
        {/* Top Header */}
        <div className="p-4 bg-app-raised border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 bg-accent-soft text-accent rounded text-[11px] font-mono font-bold tabular-nums">
              Passo {currentStepIndex + 1} de {TOUR_STEPS.length}
            </span>
            <span className="text-xs font-semibold text-ink-muted">Tour do Grid RH</span>
          </div>

          <button
            onClick={handleSkip}
            aria-label="Fechar tour"
            className="p-1 text-ink-faint hover:text-ink rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-xl border border-line bg-app-raised text-accent shrink-0">
              <IconComponent className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-1">
              <h3 id="tour-title" className="text-base font-bold text-ink">
                {step.title}
              </h3>
              <p className="text-xs text-ink-muted font-medium">
                {step.subtitle}
              </p>
            </div>
          </div>

          <p className="text-xs text-ink leading-relaxed bg-app-raised p-3.5 rounded-xl border border-line">
            {step.content}
          </p>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-ok bg-ok-soft p-2.5 rounded border border-ok/20">
              <ShieldCheck className="w-4 h-4 text-ok shrink-0" />
              <span>{step.keyFeature}</span>
            </div>

            <div className="text-[11px] text-warn bg-warn-soft p-2.5 rounded border border-warn/20">
              💡 {step.tip}
            </div>
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center gap-1.5 pt-2">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentStepIndex(idx)}
                aria-label={`Ir para o passo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === currentStepIndex ? 'w-6 bg-accent' : 'w-2 bg-line hover:bg-line-strong'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="p-4 bg-app-raised border-t border-line flex items-center justify-between">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-semibold text-ink-muted hover:text-ink px-3 py-1.5 rounded"
          >
            Pular Tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirstStep && (
              <Button variant="outline" size="sm" onClick={handlePrev}>
                <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                Anterior
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleNext}
            >
              {isLastStep ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  Concluir Tour
                </>
              ) : (
                <>
                  Próximo
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
