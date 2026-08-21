import React, { useState, useRef, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface VirtualizedListProps<T> {
  items: T[];
  itemHeight: number; // Altura estimada de cada linha em pixels (ex: 56)
  containerHeight: number; // Altura visível da lista (ex: 400)
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  enablePagination?: boolean;
  pageSize?: number;
  emptyState?: React.ReactNode;
  className?: string;
}

export function VirtualizedList<T>({
  items,
  itemHeight,
  containerHeight,
  renderItem,
  keyExtractor,
  enablePagination = false,
  pageSize = 50,
  emptyState,
  className = '',
}: VirtualizedListProps<T>) {
  const [scrollTop, setScrollTop] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const containerRef = useRef<HTMLDivElement>(null);

  // Paginação opcional
  const paginatedItems = useMemo(() => {
    if (!enablePagination) return items;
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, enablePagination, currentPage, pageSize]);

  const totalPages = Math.ceil(items.length / pageSize);

  // Janela Virtual (Windowing)
  const totalItems = paginatedItems.length;
  const totalContentHeight = totalItems * itemHeight;

  // Buffer de renderização superior e inferior para evitar piscar na rolagem
  const bufferCount = 4;
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - bufferCount);
  const visibleCount = Math.ceil(containerHeight / itemHeight) + 2 * bufferCount;
  const endIndex = Math.min(totalItems - 1, startIndex + visibleCount);

  const visibleItems = useMemo(() => {
    const slice: { item: T; index: number; top: number }[] = [];
    for (let i = startIndex; i <= endIndex; i++) {
      if (paginatedItems[i]) {
        slice.push({
          item: paginatedItems[i],
          index: i,
          top: i * itemHeight,
        });
      }
    }
    return slice;
  }, [paginatedItems, startIndex, endIndex, itemHeight]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  };

  if (items.length === 0) {
    return emptyState ? (
      <>{emptyState}</>
    ) : (
      <div className="p-8 text-center text-xs text-ink-muted">
        Nenhum registro encontrado.
      </div>
    );
  }

  return (
    <div className={`flex flex-col font-sans ${className}`}>
      {/* Container com Scroll Virtualizado */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        style={{ height: containerHeight }}
        role="region"
        aria-label="Lista virtualizada com alta performance"
        className="overflow-y-auto relative w-full border border-line rounded-xl bg-app-surface"
      >
        <div style={{ height: totalContentHeight, position: 'relative', width: '100%' }}>
          {visibleItems.map(({ item, index, top }) => (
            <div
              key={keyExtractor(item, index)}
              style={{
                position: 'absolute',
                top: `${top}px`,
                left: 0,
                right: 0,
                height: `${itemHeight}px`,
              }}
            >
              {renderItem(item, index)}
            </div>
          ))}
        </div>
      </div>

      {/* Controles de Paginação */}
      {enablePagination && totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 px-1 text-xs text-ink-muted">
          <span>
            Exibindo {(currentPage - 1) * pageSize + 1} a{' '}
            {Math.min(currentPage * pageSize, items.length)} de {items.length} itens
          </span>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => {
                setCurrentPage((p) => Math.max(1, p - 1));
                if (containerRef.current) containerRef.current.scrollTop = 0;
              }}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Anterior
            </Button>

            <span className="px-2 font-semibold text-ink font-mono tabular-nums">
              Página {currentPage} de {totalPages}
            </span>

            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() => {
                setCurrentPage((p) => Math.min(totalPages, p + 1));
                if (containerRef.current) containerRef.current.scrollTop = 0;
              }}
            >
              Próximo
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
