import { describe, expect, it } from 'vitest';
import { fetchAllRows } from '../supabasePaging';

const source = (n: number) => Array.from({ length: n }, (_, i) => i);
const pager = (rows: number[]) => async (from: number, to: number) => ({ data: rows.slice(from, to + 1), error: null });

describe('fetchAllRows', () => {
  it('junta todas as paginas (mais que o teto de uma consulta)', async () => {
    expect(await fetchAllRows(pager(source(2500)), { pageSize: 1000 })).toHaveLength(2500);
  });

  it('para quando a ultima pagina vem incompleta, sem pedir pagina vazia extra', async () => {
    let calls = 0;
    const rows = source(1500);
    await fetchAllRows(async (f, t) => { calls++; return { data: rows.slice(f, t + 1), error: null }; }, { pageSize: 1000 });
    expect(calls).toBe(2);
  });

  it('lista vazia devolve vazio', async () => {
    expect(await fetchAllRows(pager([]))).toEqual([]);
  });

  it('propaga o erro em vez de devolver resultado parcial', async () => {
    await expect(fetchAllRows(async () => ({ data: null, error: { message: 'boom' } }))).rejects.toThrow('boom');
  });

  it('falha explicitamente acima do teto (nunca trunca em silencio)', async () => {
    await expect(fetchAllRows(pager(source(5000)), { pageSize: 1000, maxRows: 3000 })).rejects.toThrow(/acima de 3000/);
  });
});
