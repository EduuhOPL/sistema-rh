// ==============================================================================
// PARSER E IMPORTADOR DE ARQUIVOS DE PONTO EXTERNO (AFD / AFDT - PORTARIA 671)
// Centralização de registros de relógios físicos (Control iD, Dimep, Henry, Secullum)
// ==============================================================================

import { TimeLog, TimeLogType } from '../types/rh';

export interface ImportedPunchLog {
  nsr: number; // Número Sequencial de Registro
  timestamp: string; // ISO string formatada
  pisOrCpf: string;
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
      // Tipo 1: Registro de Cabeçalho do AFD
      if (line.length >= 10 && line[9] === '1') {
        const cnpjRaw = line.substring(11, 25);
        companyCnpj = cnpjRaw.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
        companyName = line.substring(50, 150).trim();
        repSerialNumber = line.substring(25, 42).trim();
      }
      // Tipo 3: Registro de Marcação de Ponto
      // Estrutura clássica Portaria 1.510 / Portaria 671:
      // Posição 0-8: NSR (9 dígitos)
      // Posição 9: Tipo de Registro ('3')
      // Posição 10-17: Data (DDMMAAAA)
      // Posição 18-21: Hora (HHMM)
      // Posição 22-33: PIS do Empregado (11 ou 12 dígitos)
      else if (line.length >= 33 && line[9] === '3') {
        try {
          const nsr = parseInt(line.substring(0, 9), 10);
          const day = line.substring(10, 12);
          const month = line.substring(12, 14);
          const year = line.substring(14, 18);
          const hour = line.substring(18, 20);
          const minute = line.substring(20, 22);
          const pisOrCpf = line.substring(22, 34).trim();

          const isoTimestamp = `${year}-${month}-${day}T${hour}:${minute}:00.000Z`;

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
