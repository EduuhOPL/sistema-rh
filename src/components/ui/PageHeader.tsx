import React from 'react';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumb?: string;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  badge,
  actions,
  breadcrumb,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line ${className}`}>
      <div>
        {breadcrumb && (
          <span className="text-[11px] font-medium text-ink-faint block mb-1">
            {breadcrumb}
          </span>
        )}
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl font-bold text-ink tracking-tight font-sans">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-xs text-ink-muted mt-1 max-w-3xl font-sans">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2.5 flex-wrap flex-shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};
