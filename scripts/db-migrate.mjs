#!/usr/bin/env node
// Aplica as migracoes pendentes de supabase/migrations num banco Postgres, registrando o que
// ja foi aplicado (tabela public.applied_migrations) para NUNCA reaplicar.
//
//   DATABASE_URL=postgres://... node scripts/db-migrate.mjs            -> aplica as pendentes
//   DATABASE_URL=postgres://... node scripts/db-migrate.mjs --baseline -> marca TODAS como aplicadas
//                                                                         sem executar (uma vez, em bancos
//                                                                         que ja receberam as migracoes
//                                                                         manualmente, como a producao)
//   ... --dry-run  -> so lista o que seria aplicado
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { pendingMigrations } from './lib/migrations.mjs';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations');
const args = new Set(process.argv.slice(2));

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL (string de conexao Postgres do projeto Supabase).');
  process.exit(2);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS public.applied_migrations (
    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await client.query('ALTER TABLE public.applied_migrations ENABLE ROW LEVEL SECURITY');

  const { rows } = await client.query('SELECT name FROM public.applied_migrations');
  const files = readdirSync(dir);
  const pending = pendingMigrations(files, rows.map((r) => r.name));

  if (args.has('--baseline')) {
    for (const name of pending) {
      await client.query('INSERT INTO public.applied_migrations (name) VALUES ($1) ON CONFLICT DO NOTHING', [name]);
    }
    console.log(`Baseline: ${pending.length} migracao(oes) marcada(s) como aplicada(s), nada foi executado.`);
  } else if (pending.length === 0) {
    console.log('Nenhuma migracao pendente.');
  } else {
    console.log(`${pending.length} migracao(oes) pendente(s):\n - ${pending.join('\n - ')}`);
    if (!args.has('--dry-run')) {
      for (const name of pending) {
        process.stdout.write(`Aplicando ${name} ... `);
        try {
          await client.query('BEGIN');
          await client.query(readFileSync(join(dir, name), 'utf8'));
          await client.query('INSERT INTO public.applied_migrations (name) VALUES ($1)', [name]);
          await client.query('COMMIT');
          console.log('ok');
        } catch (err) {
          await client.query('ROLLBACK');
          console.log('FALHOU');
          console.error(`\n${name}: ${err.message}\nNada desta migracao foi gravada; as anteriores permanecem.`);
          process.exitCode = 1;
          break;
        }
      }
    }
  }
} finally {
  await client.end();
}
