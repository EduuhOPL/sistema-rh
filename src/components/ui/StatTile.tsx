import React from 'react';

export interface StatTileProps {
  label: string;
  value: string | number;
  subtext?: string | React.ReactNode;
  icon?: React.ReactNode;
  state?: 'default' | 'ok' | 'warn' | 'crit';
  status?: 'default' | 'ok' | 'warn' | 'crit' | 'neutral' | 'accent';
  trend?: {
    value: string | number;
    isPositive?: boolean;
  };
  className?: string;
  onClick?: () => void;
}

export const StatTile: React.FC<StatTileProps> = ({
  label,
  value,
  subtext,
  icon,
  state,
  status,
  trend,
  className = '',
  onClick,
}) => {
  const effectiveState = state || (status === 'neutral' ? 'default' : status === 'accent' ? 'default' : status) || 'default';

  const stateBorder = {
    default: 'border-line',
    ok: 'border-l-4 border-l-ok border-line',
    warn: 'border-l-4 border-l-warn border-line',
    crit: 'border-l-4 border-l-crit border-line',
  };

  const stateText = {
    default: 'text-ink',
    ok: 'text-ok',
    warn: 'text-warn',
    crit: 'text-crit',
  };

  return (
    <div
      onClick={onClick}
      className={`bg-app-surface border rounded-xl p-[18px] shadow-sm flex flex-col justify-between transition-all ${stateBorder[effectiveState]} ${
        onClick ? 'cursor-pointer hover:border-line-strong' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold text-ink-muted uppercase tracking-wider font-sans truncate">
          {label}
        </span>
        {icon && <div className="text-ink-muted flex-shrink-0">{icon}</div>}
      </div>

      <div className="flex items-baseline gap-2 my-1">
        <span className={`text-2xl font-bold font-sans tabular-nums tracking-tight ${stateText[effectiveState]}`}>
          {value}
        </span>
        {trend && (
          <span
            className={`text-xs font-mono font-semibold tabular-nums flex items-center gap-0.5 ${
              trend.isPositive ? 'text-ok' : 'text-crit'
            }`}
          >
            {trend.isPositive ? '↑' : '↓'} {trend.value}
          </span>
        )}
      </div>

      {subtext && (
        <div className="text-[11px] text-ink-muted font-sans mt-1 leading-snug">
          {subtext}
        </div>
      )}
    </div>
  );
};
