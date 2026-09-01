import { describe, it, expect } from 'vitest';
import { BIDataWarehouseService } from '../biDataWarehouseService';

const FIXTURE_EMPLOYEES = [
  { id: 'usr-001', departamento: 'Tecnologia & TI', baseSalary: 8500, dataAdmissao: '2024-03-10' },
  { id: 'usr-002', departamento: 'Recursos Humanos', baseSalary: 5500, dataAdmissao: '2023-08-01' },
];

const FIXTURE_CLIMATE = [
  { department: 'Tecnologia & TI', enpsScore: 9, moodType: 'Entusiasmado' },
  { department: 'Recursos Humanos', enpsScore: 5, moodType: 'Desafiado' },
];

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

  it('deve gerar dataset anonimizado a partir de dados reais de colaboradores e clima', () => {
    const dataset = BIDataWarehouseService.generateStarSchemaDataset(FIXTURE_EMPLOYEES, FIXTURE_CLIMATE);

    expect(dataset.lgpdComplianceHash).toBeDefined();
    expect(dataset.dimensao_departamentos).toEqual(['Recursos Humanos', 'Tecnologia & TI']);
    expect(dataset.fatos_colaboradores.length).toBe(2);
    expect(dataset.fatos_clima.length).toBe(2);
    expect(dataset.fatos_colaboradores[0].user_pseudo_id).toContain('ANON_');
    expect(dataset.fatos_clima[0].categoria_enps).toBe('PROMOTOR');
    expect(dataset.fatos_clima[1].categoria_enps).toBe('DETRATOR');
  });

  it('deve exportar tabela de fatos em formato CSV formatado', () => {
    const dataset = BIDataWarehouseService.generateStarSchemaDataset(FIXTURE_EMPLOYEES, FIXTURE_CLIMATE);
    const csv = BIDataWarehouseService.exportToCSV(dataset);

    expect(csv).toContain('departamento;faixa_salarial;mes_admissao;user_pseudo_id');
    expect(csv).toContain('ANON_');
  });
});
