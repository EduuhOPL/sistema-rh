import { describe, it, expect } from 'vitest';
import { BIDataWarehouseService } from '../biDataWarehouseService';

describe('Exportador de Data Warehouse e BI Anonimizado (BIDataWarehouseService)', () => {
  it('deve anonimizar identificadores de forma determinística e irreversível', () => {
    const rawCpf = '123.456.789-00';
    const anon1 = BIDataWarehouseService.anonymizeIdentifier(rawCpf);
    const anon2 = BIDataWarehouseService.anonymizeIdentifier(rawCpf);

    expect(anon1).toBe(anon2); // Determinístico
    expect(anon1).toContain('ANON_');
    expect(anon1).not.toContain('123.456'); // Não expõe dados reais
  });

  it('deve agrupar salários em faixas para evitar reidentificação LGPD', () => {
    expect(BIDataWarehouseService.getSalaryBracket(2500)).toBe('Até R$ 3.000');
    expect(BIDataWarehouseService.getSalaryBracket(4500)).toBe('R$ 3.000 a R$ 6.000');
    expect(BIDataWarehouseService.getSalaryBracket(8500)).toBe('R$ 6.000 a R$ 10.000');
    expect(BIDataWarehouseService.getSalaryBracket(20000)).toBe('Acima de R$ 15.000');
  });

  it('deve gerar dataset em Star Schema com fatos e dimensões', () => {
    const dataset = BIDataWarehouseService.generateStarSchemaDataset();

    expect(dataset.lgpdComplianceHash).toBeDefined();
    expect(dataset.dimensao_filiais.length).toBeGreaterThan(0);
    expect(dataset.dimensao_departamentos.length).toBeGreaterThan(0);
    expect(dataset.fatos_jornada.length).toBeGreaterThan(0);
    expect(dataset.fatos_folha.length).toBeGreaterThan(0);
    expect(dataset.fatos_clima.length).toBeGreaterThan(0);
  });

  it('deve exportar tabela de fatos em formato CSV formatado', () => {
    const dataset = BIDataWarehouseService.generateStarSchemaDataset();
    const csv = BIDataWarehouseService.exportToCSV(dataset);

    expect(csv).toContain('ano_mes;departamento;filial');
    expect(csv).toContain('ANON_');
  });
});
