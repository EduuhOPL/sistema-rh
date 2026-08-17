import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  header,
  footer,
}) => {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col transition-all duration-200 ${className}`}>
      {header && <div className="px-6 py-4.5 border-b border-slate-100 bg-slate-50/50">{header}</div>}
      <div className="p-6 flex-1">{children}</div>
      {footer && <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50">{footer}</div>}
    </div>
  );
};
