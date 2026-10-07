/**
 * Diferenca (ms) entre o relogio do servidor e o do aparelho, compensando metade do tempo de ida e volta.
 * offset > 0: o aparelho esta atrasado em relacao ao servidor.
 */
export function computeClockOffset(serverIso: string, requestStartedMs: number, responseReceivedMs: number): number | null {
  const serverMs = Date.parse(serverIso);
  if (Number.isNaN(serverMs) || responseReceivedMs < requestStartedMs) return null;
  const estimatedServerNow = serverMs + (responseReceivedMs - requestStartedMs) / 2;
  return estimatedServerNow - responseReceivedMs;
}
