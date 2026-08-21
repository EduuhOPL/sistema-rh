import React from 'react';
import { FolderOpen } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={`p-8 text-center flex flex-col items-center justify-center bg-app-surface border border-dashed border-line rounded-xl ${className}`}>
      <div className="w-12 h-12 rounded-full bg-app-raised flex items-center justify-center text-ink-muted mb-3">
        {icon || <FolderOpen className="w-6 h-6 text-current" />}
      </div>
      <h3 className="text-sm font-bold text-ink mb-1 font-sans">{title}</h3>
      {description && (
        <p className="text-xs text-ink-muted max-w-sm mb-4 font-sans">
          {description}
        </p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
};
