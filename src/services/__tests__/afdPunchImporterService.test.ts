import { describe, it, expect } from 'vitest';
import { AFDPunchImporterService } from '../afdPunchImporterService';

describe('Parser e Importador de Ponto AFD Portaria 671 (AFDPunchImporterService)', () => {
  const sampleAfdContent = `00000000011123456780001901234567890123456EMPRESA MATRIZ TECNOLOGIA LTDA       REP-671-0001
0000000013210820260800123456789010
0000000023210820261200123456789010
0000000033210820261300123456789010
0000000043210820261800123456789010
999999999000000004`;

  it('deve extrair dados do cabeçalho e todas as batidas do arquivo AFD', () => {
    const result = AFDPunchImporterService.parseAFD(sampleAfdContent);

    expect(result.companyCnpj).toBe('12.345.678/0001-90');
    expect(result.validPunchesCount).toBe(4);
    expect(result.punches.length).toBe(4);

    // Primeira batida: 08:00
    expect(result.punches[0].timestamp).toContain('2026-08-21T08:00:00');
    expect(result.punches[0].inferredType).toBe('ENTRADA');

    // Quarta batida: 18:00
    expect(result.punches[3].timestamp).toContain('2026-08-21T18:00:00');
    expect(result.punches[3].inferredType).toBe('SAIDA');
  });

  it('deve converter registros importados para TimeLogs do CoreRH', () => {
    const parsed = AFDPunchImporterService.parseAFD(sampleAfdContent);
    const userIdMap = { '123456789010': 'user-eduardo-01' };

    const timeLogs = AFDPunchImporterService.convertToTimeLogs(parsed.punches, userIdMap);
    expect(timeLogs.length).toBe(4);
    expect(timeLogs[0].user_id).toBe('user-eduardo-01');
    expect(timeLogs[0].id).toContain('afd-punch-');
  });
});
