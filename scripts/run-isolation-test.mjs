#!/usr/bin/env node
// Roda supabase/tests/isolation.sql (que SEMPRE desfaz o que grava e devolve o resultado como
// mensagem de erro proposital) e falha se o resultado nao comecar com "OK: todos os".
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL.');
  process.exit(2);
}
const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'tests', 'isolation.sql'), 'utf8');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query(sql);
  console.error('O teste terminou sem devolver resultado (esperado: excecao "OK: todos os N testes passaram").');
  process.exitCode = 1;
} catch (err) {
  console.log(err.message);
  process.exitCode = err.message.startsWith('OK: todos os') ? 0 : 1;
} finally {
  await client.end();
}
