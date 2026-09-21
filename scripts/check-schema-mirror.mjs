#!/usr/bin/env node
// Falha se alguma migracao recente nao estiver espelhada em schema.sql.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingInSchema } from './lib/migrations.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const missing = missingInSchema(readdirSync(join(root, 'supabase', 'migrations')), readFileSync(join(root, 'schema.sql'), 'utf8'));
if (missing.length) {
  console.error('Migracoes nao espelhadas em schema.sql (cite o nome do arquivo no bloco correspondente):\n - ' + missing.join('\n - '));
  process.exit(1);
}
console.log('schema.sql espelha todas as migracoes recentes.');
