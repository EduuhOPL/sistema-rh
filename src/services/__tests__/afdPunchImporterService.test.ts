import { describe, it, expect } from 'vitest';
import { AFDPunchImporterService } from '../afdPunchImporterService';

// Monta linhas do AFD com campos de largura fixa alinhados à esquerda,
// exatamente como especificado no Anexo V da Portaria MTP nº 671/2021
// (DOU de 11/11/2021, Edição 212, Seção 1, Página 217) — para que o teste
// valide o parser contra o layout oficial, não contra um formato inventado.
function padField(value: string, width: number): string {
  return value.substring(0, width).padEnd(width, ' ');
}

function buildHeaderLine(): string {
  return [
    padField('000000000', 9), // campo 1 (001-009): fixo
    '1', // campo 2 (010): tipo do registro
    '1', // campo 3 (011): tipo de identificador do empregador (1=CNPJ)
    padField('12345678000190', 14), // campo 4 (012-025): CNPJ do empregador
    padField('', 14), // campo 5 (026-039): CNO/CAEPF (inexistente)
    padField('EMPRESA MATRIZ TECNOLOGIA LTDA', 150), // campo 6 (040-189): razão social
    padField('REP-671-0001', 17), // campo 7 (190-206): nº de fabricação/processo/registro INPI
  ].join('');
}

function buildPunchLine(nsr: number, isoDateTime: string, cpf: string): string {
  return [
    padField(String(nsr).padStart(9, '0'), 9), // campo 1 (001-009): NSR
    '3', // campo 2 (010): tipo do registro
    padField(isoDateTime, 24), // campo 3 (011-034): data e hora (formato DH)
    padField(cpf, 12), // campo 4 (035-046): CPF do empregado
    '0000', // campo 5 (047-050): CRC-16 (não validado pelo parser)
  ].join('');
}

describe('Parser e Importador de Ponto AFD - Anexo V da Portaria 671 (AFDPunchImporterService)', () => {
  const cpf = '123456789010';
  const sampleAfdContent = [
    buildHeaderLine(),
    buildPunchLine(2, '2026-08-21T08:00:00-0300', cpf),
    buildPunchLine(3, '2026-08-21T12:00:00-0300', cpf),
    buildPunchLine(4, '2026-08-21T13:00:00-0300', cpf),
    buildPunchLine(5, '2026-08-21T18:00:00-0300', cpf),
  ].join('\n');

  it('deve extrair cabeçalho e batidas do arquivo AFD conforme o layout oficial', () => {
    const result = AFDPunchImporterService.parseAFD(sampleAfdContent);

    expect(result.companyCnpj).toBe('12.345.678/0001-90');
    expect(result.companyName).toBe('EMPRESA MATRIZ TECNOLOGIA LTDA');
    expect(result.repSerialNumber).toBe('REP-671-0001');
    expect(result.validPunchesCount).toBe(4);
    expect(result.punches.length).toBe(4);

    // Primeira batida: 08:00
    expect(result.punches[0].timestamp).toContain('2026-08-21T08:00:00');
    expect(result.punches[0].pisOrCpf).toBe(cpf);
    expect(result.punches[0].inferredType).toBe('ENTRADA');

    // Quarta batida: 18:00
    expect(result.punches[3].timestamp).toContain('2026-08-21T18:00:00');
    expect(result.punches[3].inferredType).toBe('SAIDA');
  });

  it('deve converter registros importados para TimeLogs do CoreRH', () => {
    const parsed = AFDPunchImporterService.parseAFD(sampleAfdContent);
    const userIdMap = { [cpf]: 'user-eduardo-01' };

    const timeLogs = AFDPunchImporterService.convertToTimeLogs(parsed.punches, userIdMap);
    expect(timeLogs.length).toBe(4);
    expect(timeLogs[0].user_id).toBe('user-eduardo-01');
    expect(timeLogs[0].id).toContain('afd-punch-');
  });
});
