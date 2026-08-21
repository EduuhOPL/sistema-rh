import { describe, it, expect } from 'vitest';
import { InternalBenchmarkingService } from '../internalBenchmarkingService';

describe('Motor de Benchmarking Interno (InternalBenchmarkingService)', () => {
  it('deve listar todas as unidades e filiais com métricas consolidadas', () => {
    const units = InternalBenchmarkingService.getBenchmarkUnits();
    expect(units.length).toBeGreaterThanOrEqual(4);

    const matriz = units.find((u) => u.id === 'branch-sp-matriz');
    expect(matriz).toBeDefined();
    expect(matriz?.taxaAbsenteismo).toBeGreaterThan(0);
    expect(matriz?.enpsClima).toBeGreaterThan(0);
  });

  it('deve comparar duas unidades e identificar a vencedora em cada KPI', () => {
    const comparison = InternalBenchmarkingService.compareUnits('branch-sp-matriz', 'branch-rj-filial');

    expect(comparison.unitA.name).toBe('Matriz São Paulo (SP)');
    expect(comparison.unitB.name).toBe('Filial Rio de Janeiro (RJ)');
    expect(comparison.differences.length).toBe(6);
    expect(comparison.overallWinner).toBe('A');
    expect(comparison.aiRecommendations.length).toBeGreaterThan(0);
  });
});
