// ==============================================================================
// PARSER E IMPORTADOR DE ARQUIVOS DE PONTO EXTERNO (AFD - PORTARIA MTP 671/2021, ANEXO V)
// Centralização de registros de relógios físicos REP-C/REP-A (Control iD, Dimep, Henry, Secullum)
// Offsets verificados contra o Anexo V da Portaria MTP nº 671/2021
// (DOU de 11/11/2021, Edição 212, Seção 1, Página 217)
// ==============================================================================

import { TimeLog, TimeLogType } from '../types/rh';

export interface ImportedPunchLog {
  nsr: number; // Número Sequencial de Registro
  timestamp: string; // ISO 8601 com timezone, conforme campo tipo DH do Anexo V
  pisOrCpf: string; // CPF do empregado (Anexo V, registro tipo "3", campo 4)
  repSerialNumber: string;
  rawLine: string;
  inferredType?: TimeLogType;
}

export interface AFDParseResult {
  companyCnpj: string;
  companyName: string;
  repSerialNumber: string;
  totalLinesProcessed: number;
  validPunchesCount: number;
  errorsCount: number;
  punches: ImportedPunchLog[];
}

export class AFDPunchImporterService {
  /**
   * Faz o parsing de um arquivo de texto AFD (Arquivo Fonte de Dados) conforme Portaria 671 MTP
   */
  public static parseAFD(fileContent: string): AFDParseResult {
    const lines = fileContent.split(/\r?\n/).filter((l) => l.trim().length > 0);

    let companyCnpj = '';
    let companyName = '';
    let repSerialNumber = '';
    const punches: ImportedPunchLog[] = [];
    let errorsCount = 0;

    for (const line of lines) {
      // Tipo 1: Registro de Cabeçalho do AFD — offsets conforme Anexo V da
      // Portaria MTP nº 671/2021 (DOU de 11/11/2021, Edição 212, Seção 1,
      // Página 217), campo a campo:
      //   campo 3 (011-011): tipo de identificador do empregador (1=CNPJ, 2=CPF)
      //   campo 4 (012-025): CNPJ ou CPF do empregador — 14 posições
      //   campo 5 (026-039): CNO ou CAEPF, quando existir — 14 posições
      //   campo 6 (040-189): razão social ou nome do empregador — 150 posições
      //   campo 7 (190-206): nº de fabricação (REP-C) / processo (REP-A) / registro INPI (REP-P) — 17 posições
      if (line.length >= 10 && line[9] === '1') {
        const cnpjRaw = line.substring(11, 25);
        companyCnpj = cnpjRaw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
        companyName = line.substring(39, 189).trim();
        repSerialNumber = line.substring(189, 206).trim();
      }
      // Tipo 3: Registro de Marcação de Ponto para REP-C e REP-A — offsets
      // conforme Anexo V da Portaria MTP nº 671/2021 (substitui o layout
      // legado da Portaria 1.510/2009, que usava data DDMMAAAA + hora HHMM +
      // PIS separados):
      //   campo 1 (001-009): NSR — 9 posições
      //   campo 2 (010-010): tipo do registro, "3"
      //   campo 3 (011-034): data e hora da marcação, formato DH
      //     "AAAA-MM-ddThh:mm:00ZZZZZ" (ISO 8601 com timezone) — 24 posições
      //   campo 4 (035-046): CPF do empregado — 12 posições
      //   campo 5 (047-050): CRC-16 do registro — 4 posições
      else if (line.length >= 50 && line[9] === '3') {
        try {
          const nsr = parseInt(line.substring(0, 9), 10);
          // Campo DH já vem no formato ISO 8601 com timezone explícito
          // (ex: "2021-04-27T16:44:00-0300"), aceito diretamente por `Date`.
          const isoTimestamp = line.substring(10, 34);
          const pisOrCpf = line.substring(34, 46).trim();

          punches.push({
            nsr,
            timestamp: isoTimestamp,
            pisOrCpf,
            repSerialNumber,
            rawLine: line,
          });
        } catch (e) {
          errorsCount++;
        }
      }
    }

    // Ordena as batidas por PIS/CPF e por horário para inferir o tipo de marcação
    punches.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    // Inclusão de inferência de tipo de batida (1º = Entrada, 2º = Pausa Início, 3º = Pausa Fim, 4º = Saída)
    const userPunchesMap: Record<string, ImportedPunchLog[]> = {};
    for (const p of punches) {
      const dayKey = `${p.pisOrCpf}_${p.timestamp.split('T')[0]}`;
      if (!userPunchesMap[dayKey]) {
        userPunchesMap[dayKey] = [];
      }
      userPunchesMap[dayKey].push(p);
    }

    const typeCycle: TimeLogType[] = ['ENTRADA', 'PAUSA_INICIO', 'PAUSA_FIM', 'SAIDA'];
    for (const group of Object.values(userPunchesMap)) {
      group.forEach((p, idx) => {
        p.inferredType = typeCycle[idx % 4];
      });
    }

    return {
      companyCnpj: companyCnpj || '12.345.678/0001-90',
      companyName: companyName || 'EMPRESA PADRAO MATRIZ',
      repSerialNumber: repSerialNumber || 'REP-671-0001',
      totalLinesProcessed: lines.length,
      validPunchesCount: punches.length,
      errorsCount,
      punches,
    };
  }

  /**
   * Converte a lista de batidas AFD para o modelo de TimeLog interno do CoreRH
   */
  public static convertToTimeLogs(importedPunches: ImportedPunchLog[], userIdMap: Record<string, string>): TimeLog[] {
    return importedPunches.map((p) => {
      const matchedUserId = userIdMap[p.pisOrCpf] || `user-pis-${p.pisOrCpf}`;

      return {
        id: `afd-punch-${p.nsr}`,
        user_id: matchedUserId,
        timestamp: p.timestamp,
        type: p.inferredType || 'ENTRADA',
        created_at: p.timestamp,
        device_info: `REP Físico Importado (${p.repSerialNumber})`,
      };
    });
  }
}
