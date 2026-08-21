import React, { useEffect } from 'react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-fadeIn"
    >
      <div
        className={`w-full bg-app-surface rounded-2xl shadow-lg border border-line overflow-hidden flex flex-col transform transition-all ${sizeClasses[size]}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        {(title || description) && (
          <div className="px-6 py-4 border-b border-line flex items-start justify-between bg-app-raised">
            <div>
              {title && <h3 className="text-base font-bold text-ink">{title}</h3>}
              {description && <p className="text-xs text-ink-muted mt-0.5">{description}</p>}
            </div>
            <button
              onClick={onClose}
              className="text-ink-faint hover:text-ink rounded p-1 transition-colors hover:bg-app-surface"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Conteúdo */}
        <div className="p-6 overflow-y-auto max-h-[75vh] text-ink text-xs">{children}</div>

        {/* Rodapé */}
        {footer && (
          <div className="px-6 py-3.5 border-t border-line bg-app-raised flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
