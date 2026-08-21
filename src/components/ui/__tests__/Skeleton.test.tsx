import React from 'react';
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import {
  Skeleton,
  SkeletonStatTile,
  SkeletonCard,
  SkeletonDataTable,
  SkeletonApprovalCard,
} from '../Skeleton';

describe('Skeleton UI Components', () => {
  it('deve renderizar o Skeleton base com atributos corretos', () => {
    const { container } = render(<Skeleton className="h-6 w-24" />);
    const el = container.firstChild as HTMLElement;
    expect(el).toHaveClass('animate-pulse');
    expect(el).toHaveAttribute('aria-hidden', 'true');
  });

  it('deve renderizar o SkeletonStatTile com layout de KPI', () => {
    const { container } = render(<SkeletonStatTile />);
    expect(container.firstChild).toHaveClass('border');
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThanOrEqual(3);
  });

  it('deve renderizar o SkeletonCard com cabeçalho e linhas', () => {
    const { container } = render(<SkeletonCard hasHeader={true} rows={4} />);
    expect(container.querySelectorAll('.animate-pulse').length).toBe(7); // header 3 + rows 4
  });

  it('deve renderizar o SkeletonDataTable com colunas e linhas configuráveis', () => {
    const { container } = render(<SkeletonDataTable columns={4} rows={5} />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('deve renderizar o SkeletonApprovalCard', () => {
    const { container } = render(<SkeletonApprovalCard />);
    expect(container.firstChild).toBeInTheDocument();
  });
});
