import React from 'react';

interface PaginationProps {
  page: number; // 0-based
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

/** Controle simples "Anterior / Proxima" com o intervalo exibido. */
export const Pagination: React.FC<PaginationProps> = ({ page, pageSize, total, onChange }) => {
  if (total <= pageSize) return null;
  const first = page * pageSize + 1;
  const last = Math.min(total, (page + 1) * pageSize);
  const lastPage = Math.ceil(total / pageSize) - 1;
  const btn = 'rounded border border-line px-3 py-1 text-xs font-semibold text-ink hover:bg-app-raised disabled:opacity-40';

  return (
    <div className="flex items-center justify-between gap-3 px-1 pt-3 text-xs text-ink-muted">
      <span>
        {first}–{last} de {total}
      </span>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={page === 0} onClick={() => onChange(page - 1)}>
          Anterior
        </button>
        <button type="button" className={btn} disabled={page >= lastPage} onClick={() => onChange(page + 1)}>
          Próxima
        </button>
      </div>
    </div>
  );
};
