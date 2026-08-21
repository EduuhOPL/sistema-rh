import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'outline';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
}) => {
  const baseStyles = 'inline-flex items-center font-semibold rounded select-none font-sans';

  const variants = {
    success: 'bg-ok-soft text-ok border border-ok/20',
    warning: 'bg-warn-soft text-warn border border-warn/20',
    danger: 'bg-crit-soft text-crit border border-crit/20',
    info: 'bg-accent-soft text-accent border border-accent/20',
    neutral: 'bg-app-raised text-ink-muted border border-line',
    outline: 'bg-transparent text-ink-muted border border-line',
  };

  const sizes = {
    sm: 'text-[10px] px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-0.5 gap-1.5',
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}>
      {icon}
      <span>{children}</span>
    </span>
  );
};
