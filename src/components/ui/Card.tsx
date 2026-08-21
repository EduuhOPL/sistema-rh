import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  noPadding?: boolean;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  header,
  footer,
  noPadding = false,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      className={`bg-app-surface border border-line rounded-xl shadow-sm overflow-hidden flex flex-col text-ink transition-all ${className}`}
    >
      {header && (
        <div className="px-[18px] py-3.5 border-b border-line bg-app-raised font-sans text-ink font-semibold text-sm">
          {header}
        </div>
      )}
      <div className={noPadding ? 'flex-1' : 'p-[18px] flex-1'}>{children}</div>
      {footer && (
        <div className="px-[18px] py-3.5 border-t border-line bg-app-raised text-xs text-ink-muted">
          {footer}
        </div>
      )}
    </div>
  );
};
