import { describe, expect, it } from 'vitest';
import { listMigrationFiles, missingInSchema, pendingMigrations } from '../../scripts/lib/migrations.mjs';

describe('runner de migracoes', () => {
  const files = ['20260919000002_b.sql', 'README.md', '20260821000001_a.sql', '20260919000001_c.sql'];

  it('ordena por nome e ignora arquivos que nao sao migracao', () => {
    expect(listMigrationFiles(files)).toEqual(['20260821000001_a.sql', '20260919000001_c.sql', '20260919000002_b.sql']);
  });

  it('so devolve as pendentes, na ordem', () => {
    expect(pendingMigrations(files, ['20260821000001_a.sql'])).toEqual(['20260919000001_c.sql', '20260919000002_b.sql']);
    expect(pendingMigrations(files, listMigrationFiles(files))).toEqual([]);
  });

  it('exige espelho no schema.sql so das migracoes recentes', () => {
    const schema = '-- ver 20260919000001_c.sql';
    expect(missingInSchema(files, schema)).toEqual(['20260919000002_b.sql']);
  });
});
