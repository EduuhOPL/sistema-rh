/**
 * O PostgREST/Supabase devolve no maximo 1000 linhas por consulta e NAO avisa quando corta.
 * Para calculos que precisam de TODAS as linhas, use este helper: busca pagina a pagina
 * (a consulta deve ter ORDER BY estavel, ex.: .order('id')) e falha explicitamente se passar do teto
 * em vez de devolver um resultado truncado.
 */
export interface PageResult<T> {
  data: T[] | null;
  error: { message: string } | null;
}

export async function fetchAllRows<T>(
  page: (from: number, to: number) => PromiseLike<PageResult<T>>,
  options: { pageSize?: number; maxRows?: number } = {},
): Promise<T[]> {
  const pageSize = options.pageSize ?? 1000;
  const maxRows = options.maxRows ?? 100_000;
  const rows: T[] = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await page(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < pageSize) return rows;
    if (rows.length >= maxRows) {
      throw new Error(`Consulta acima de ${maxRows} linhas: refine o filtro em vez de carregar tudo.`);
    }
  }
}
