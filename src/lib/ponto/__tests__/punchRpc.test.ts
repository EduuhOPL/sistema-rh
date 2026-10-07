import { describe, it, expect, vi, beforeEach } from 'vitest';

const rpc = vi.fn();
vi.mock('../../supabaseClient', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));

import { callPunchRpc, isMissingNewPunchFunction } from '../punchRpc';

const args = { type: 'ENTRADA', pin: '1234', latitude: null, longitude: null, deviceInfo: 'DEV' };

describe('callPunchRpc', () => {
  beforeEach(() => rpc.mockReset());

  it('envia o horario do aparelho e a marca offline na funcao nova', async () => {
    rpc.mockResolvedValueOnce({ data: { id: 'x' }, error: null });
    await callPunchRpc({ ...args, clientTimestamp: '2026-10-07T10:00:00Z', offline: true });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_client_timestamp: '2026-10-07T10:00:00Z', p_offline: true });
  });

  it('cai na assinatura antiga quando o banco ainda nao tem a migracao', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
    rpc.mockResolvedValueOnce({ data: { id: 'x' }, error: null });
    const res = await callPunchRpc(args);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[1][1]).not.toHaveProperty('p_client_timestamp');
    expect(res.data).toEqual({ id: 'x' });
  });

  it('nao repete a chamada em erro de PIN', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: '28P01', message: 'PIN incorreto.' } });
    const res = await callPunchRpc(args);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(res.error?.message).toBe('PIN incorreto.');
  });

  it('detecta funcao inexistente', () => {
    expect(isMissingNewPunchFunction({ code: 'PGRST202' })).toBe(true);
    expect(isMissingNewPunchFunction({ message: 'Could not find the function public.x' })).toBe(true);
    expect(isMissingNewPunchFunction({ code: '28P01', message: 'PIN incorreto.' })).toBe(false);
    expect(isMissingNewPunchFunction(null)).toBe(false);
  });
});
