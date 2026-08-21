import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', ...props }) => {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-app-raised rounded ${className}`}
      {...props}
    />
  );
};

export const SkeletonStatTile: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`p-4 bg-app-surface border border-line rounded-2xl shadow-sm space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-24 rounded" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
      <Skeleton className="h-7 w-28 rounded-md" />
      <Skeleton className="h-3 w-36 rounded" />
    </div>
  );
};

export const SkeletonCard: React.FC<{
  className?: string;
  hasHeader?: boolean;
  rows?: number;
}> = ({ className = '', hasHeader = true, rows = 3 }) => {
  return (
    <div
      aria-hidden="true"
      className={`bg-app-surface border border-line rounded-2xl shadow-sm overflow-hidden ${className}`}
    >
      {hasHeader && (
        <div className="px-[18px] py-4 border-b border-line bg-app-raised flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
          <Skeleton className="h-6 w-16 rounded" />
        </div>
      )}
      <div className="p-[18px] space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-4 w-full rounded"
            style={{ width: `${Math.max(60, 100 - i * 15)}%` }}
          />
        ))}
      </div>
    </div>
  );
};

export const SkeletonDataTable: React.FC<{
  columns?: number;
  rows?: number;
  className?: string;
}> = ({ columns = 5, rows = 6, className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`bg-app-surface border border-line rounded-2xl shadow-sm overflow-hidden ${className}`}
    >
      {/* Cabeçalho da Tabela */}
      <div className="h-[38px] px-4 bg-app-raised border-b border-line flex items-center justify-between gap-4">
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={i} className="h-3.5 flex-1 max-w-[120px] rounded" />
        ))}
      </div>

      {/* Linhas da Tabela */}
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="h-[38px] px-4 flex items-center justify-between gap-4"
          >
            {Array.from({ length: columns }).map((_, colIdx) => (
              <Skeleton
                key={colIdx}
                className="h-3.5 flex-1 max-w-[140px] rounded"
                style={{ opacity: 0.6 + ((rowIdx % 3) * 0.15) }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

export const SkeletonApprovalCard: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`p-4 bg-app-surface border border-line rounded-2xl shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-start gap-3 min-w-[220px]">
        <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
        <div className="space-y-1.5 flex-1">
          <Skeleton className="h-3.5 w-28 rounded" />
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
      </div>

      <div className="flex-1 space-y-2 border-t lg:border-t-0 lg:border-l border-line pt-3 lg:pt-0 lg:pl-4 w-full">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-4 w-32 rounded" />
        </div>
        <Skeleton className="h-10 w-full rounded" />
      </div>

      <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 w-full lg:w-auto justify-end flex-shrink-0">
        <Skeleton className="h-8 w-18 rounded" />
        <Skeleton className="h-8 w-18 rounded" />
      </div>
    </div>
  );
};

export default Skeleton;
