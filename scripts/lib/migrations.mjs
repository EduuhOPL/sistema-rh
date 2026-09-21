// Logica pura do runner de migracoes (testada em src/../scripts.test).

/** Ordem de aplicacao = ordem lexicografica do nome (prefixo AAAAMMDDNNNNNN). */
export function listMigrationFiles(names) {
  return names.filter((n) => /^\d{14}_.+\.sql$/.test(n)).sort();
}

/** Migracoes ainda nao aplicadas, na ordem. */
export function pendingMigrations(allFiles, appliedNames) {
  const applied = new Set(appliedNames);
  return listMigrationFiles(allFiles).filter((f) => !applied.has(f));
}

/**
 * Convencao do projeto: toda migracao a partir de MIRROR_FROM precisa estar espelhada em
 * schema.sql (o arquivo cita o nome da migracao). Retorna as que faltam.
 */
export const MIRROR_FROM = '20260916000000';
export function missingInSchema(migrationFiles, schemaSql) {
  return listMigrationFiles(migrationFiles).filter(
    (f) => f.slice(0, 14) >= MIRROR_FROM && !schemaSql.includes(f),
  );
}
