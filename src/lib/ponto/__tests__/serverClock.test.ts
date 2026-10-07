import { describe, it, expect } from 'vitest';
import { computeClockOffset } from '../serverClock';

describe('computeClockOffset', () => {
  it('compensa metade do tempo de ida e volta', () => {
    // servidor respondeu 12:00:00.000; pedido durou 200 ms; o aparelho recebeu em t=1_000_200
    const server = '2026-10-07T12:00:00.000Z';
    const serverMs = Date.parse(server);
    const offset = computeClockOffset(server, 1_000_000, 1_000_200)!;
    // servidor "agora" estimado = serverMs + 100; aparelho = 1_000_200
    expect(offset).toBe(serverMs + 100 - 1_000_200);
  });

  it('retorna 0 quando os relogios batem e a rede e instantanea', () => {
    const now = Date.now();
    expect(computeClockOffset(new Date(now).toISOString(), now, now)).toBe(0);
  });

  it('rejeita data invalida e tempos invertidos', () => {
    expect(computeClockOffset('nao-e-data', 1, 2)).toBeNull();
    expect(computeClockOffset('2026-10-07T12:00:00Z', 10, 5)).toBeNull();
  });
});
