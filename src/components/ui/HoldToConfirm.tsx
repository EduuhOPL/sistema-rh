import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useUIStore } from '../../store/useUIStore';
import { Check, Loader2 } from 'lucide-react';

export interface HoldToConfirmProps {
  label: string;
  confirmingLabel?: string;
  doneLabel?: string;
  holdMs?: number;
  variant?: 'primary' | 'danger' | 'success' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  onConfirm: () => void | Promise<void>;
}

export const HoldToConfirm: React.FC<HoldToConfirmProps> = ({
  label,
  confirmingLabel = 'Segure para confirmar...',
  doneLabel = 'Confirmado com sucesso!',
  holdMs = 1000,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  onConfirm,
}) => {
  const { reducedMotion } = useUIStore();
  const [progress, setProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const [isDone, setIsDone] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const startTimeRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isHoldingRef = useRef<boolean>(false);

  // Limpeza de animação
  const cancelHold = useCallback(() => {
    if (isHoldingRef.current && !isDone && !isProcessing) {
      isHoldingRef.current = false;
      setIsHolding(false);
      setProgress(0);
      startTimeRef.current = null;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setAnnouncement('Confirmação cancelada.');
    }
  }, [isDone, isProcessing]);

  const executeConfirm = useCallback(async () => {
    isHoldingRef.current = false;
    setIsHolding(false);
    setProgress(100);
    setIsProcessing(true);
    setAnnouncement('Ação confirmada com sucesso.');

    try {
      await onConfirm();
      setIsDone(true);
    } catch {
      // Caso ocorra erro, cancela o estado
      cancelHold();
    } finally {
      setIsProcessing(false);
      setTimeout(() => {
        setIsDone(false);
        setProgress(0);
      }, 2000);
    }
  }, [onConfirm, cancelHold]);

  const updateProgress = useCallback(() => {
    if (!startTimeRef.current || !isHoldingRef.current) return;

    const elapsed = Date.now() - startTimeRef.current;
    const currentProgress = Math.min((elapsed / holdMs) * 100, 100);
    setProgress(currentProgress);

    if (elapsed >= holdMs) {
      executeConfirm();
    } else {
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    }
  }, [holdMs, executeConfirm]);

  const startHold = useCallback(() => {
    if (disabled || isDone || isProcessing || isHoldingRef.current) return;

    isHoldingRef.current = true;
    setIsHolding(true);
    setProgress(0);
    startTimeRef.current = Date.now();
    setAnnouncement(`Iniciando confirmação. Continue segurando por ${(holdMs / 1000).toFixed(0)} segundo.`);

    animationFrameRef.current = requestAnimationFrame(updateProgress);
  }, [disabled, isDone, isProcessing, holdMs, updateProgress]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Eventos de teclado (Espaço e Enter)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === 'Enter' || e.key === ' ') && !isHoldingRef.current) {
      e.preventDefault();
      startHold();
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      cancelHold();
    }
  };

  // Variantes de cores do botão
  const variantStyles = {
    primary: 'bg-accent text-accent-on hover:bg-accent-hover active:bg-accent-hover',
    danger: 'bg-crit text-white hover:bg-crit-hover active:bg-crit-hover',
    success: 'bg-ok text-white hover:bg-ok-hover active:bg-ok-hover',
    outline: 'bg-app-surface text-ink border border-line hover:bg-app-raised',
    ghost: 'bg-transparent text-ink-muted hover:bg-app-raised hover:text-ink',
  };

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 min-h-[32px]',
    md: 'text-xs px-4 py-2 min-h-[38px]',
    lg: 'text-sm px-5 py-2.5 min-h-[44px]',
  };

  // Tempo restante em segundos para modo de movimento reduzido
  const remainingSeconds = Math.max(0, ((holdMs - (progress / 100) * holdMs) / 1000)).toFixed(1);

  return (
    <>
      {/* Elemento de anúncio ARIA acessível */}
      <span className="sr-only" aria-live="polite" role="status">
        {announcement}
      </span>

      <button
        type="button"
        disabled={disabled || isProcessing}
        onMouseDown={startHold}
        onMouseUp={cancelHold}
        onMouseLeave={cancelHold}
        onTouchStart={startHold}
        onTouchEnd={cancelHold}
        onTouchCancel={cancelHold}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        className={`relative overflow-hidden font-sans font-semibold rounded select-none transition-all duration-150 inline-flex items-center justify-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
          variantStyles[variant]
        } ${sizeStyles[size]} ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-[0.98]'
        } ${className}`}
        aria-label={label}
      >
        {/* Barra animada de preenchimento de progresso (somente se não for movimento reduzido) */}
        {!reducedMotion && isHolding && !isDone && (
          <span
            className="absolute left-0 top-0 bottom-0 bg-black/20 pointer-events-none transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        )}

        {/* Conteúdo do botão */}
        <span className="relative z-10 flex items-center justify-center gap-1.5">
          {isProcessing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Processando...</span>
            </>
          ) : isDone ? (
            <>
              <Check className="w-3.5 h-3.5 text-white" />
              <span>{doneLabel}</span>
            </>
          ) : isHolding ? (
            reducedMotion ? (
              <span>
                {confirmingLabel} ({remainingSeconds}s)
              </span>
            ) : (
              <span>{confirmingLabel}</span>
            )
          ) : (
            <span>{label}</span>
          )}
        </span>
      </button>
    </>
  );
};

export default HoldToConfirm;
