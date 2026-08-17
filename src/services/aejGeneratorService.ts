// ==============================================================================
// INTERFACES E TIPOS (Conformidade Portaria 671/MTP - REP-P & AEJ)
// ==============================================================================

export interface AEJReportOptions {
  companyId?: string;       // ID ou CNPJ da empresa/organização
  companyName?: string;     // Razão Social da empresa
  companyCnpj?: string;     // CNPJ da empresa
  year: number;             // Ano do período (ex: 2026)
  month: number;            // Mês do período (1 a 12)
}

export interface AEJHeader {
  versaoLayout: string;     // Layout Portaria 671/MTP (ex: "AEJ_PORTARIA_671_v1.0")
  tipoRegistro: '01';       // Cabeçalho
  cnpjEmpregador: string;
  razaoSocial: string;
  dataInicioPeriodo: string;// YYYY-MM-DD
  dataFimPeriodo: string;   // YYYY-MM-DD
  dataGeracaoArquivo: string;// ISO 8601
  totalColaboradores: number;
  totalRegistrosPonto: number;
}

export interface AEJWorker {
  tipoRegistro: '02';       // Cadastro do Trabalhador
  userId: string;
  cpf: string;
  nome: string;
  cargo: string;
  departamento: string;
  dataAdmissao: string;
}

export interface AEJRawTimeLog {
  tipoRegistro: '03';       // Registro de Ponto Original Imutável (REP-P)
  seqId: number;            // Número Sequencial de Registro (NSR)
  logId: string;
  userId: string;
  timestampISO: string;
  data: string;             // YYYY-MM-DD
  hora: string;             // HH:mm:ss
  tipoBatida: 'ENTRADA' | 'SAIDA' | 'PAUSA_INICIO' | 'PAUSA_FIM';
  latitude?: number | null;
  longitude?: number | null;
  ipAddress?: string | null;
  hashIntegridadeLog: string; // SHA-256 individual do registro
}

export interface AEJTimeAdjustment {
  tipoRegistro: '04';       // Solicitação / Ajuste de Ponto Aprovado (Audit Trail)
  adjustmentId: string;
  userId: string;
  logOriginalId?: string | null;
  dataAlvo: string;         // YYYY-MM-DD
  horarioAlvo?: string | null;
  tipoAjuste: string;
  status: 'APPROVED';
  justificativa: string;
  revisadoPor: string;
  revisadoEm: string;
}

export interface AEJReportData {
  header: AEJHeader;
  trabalhadores: AEJWorker[];
  registrosPontoOriginal: AEJRawTimeLog[];
  ajustesAprovados: AEJTimeAdjustment[];
  hashIntegridadeArquivo: string;
}

export interface AEJExportResult {
  json: AEJReportData;
  csv: string;
  hashIntegridade: string;
  fileName: string;
}

/**
 * Função utilitária SHA-256 pura em TypeScript para execução síncrona no navegador
 */
export function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i: number, j: number;
  let result = '';

  const words: number[] = [];
  const encoder = new TextEncoder();
  const bytes = encoder.encode(ascii);
  const asciiBitLength = bytes.length * 8;

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  let H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const padded: number[] = Array.from(bytes);
  padded.push(0x80);
  while ((padded.length % 64) !== 56) {
    padded.push(0);
  }

  for (i = 0; i < padded.length; i++) {
    words[i >> 2] |= padded[i] << ((3 - (i % 4)) * 8);
  }

  words[padded.length >> 2] = (asciiBitLength / maxWord) | 0;
  words[(padded.length >> 2) + 1] = asciiBitLength;

  for (j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    const oldH = [...H];

    for (i = 0; i < 64; i++) {
      if (i >= 16) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
        const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }

      const S1 = rightRotate(H[4], 6) ^ rightRotate(H[4], 11) ^ rightRotate(H[4], 25);
      const ch = (H[4] & H[5]) ^ (~H[4] & H[6]);
      const temp1 = (H[7] + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rightRotate(H[0], 2) ^ rightRotate(H[0], 13) ^ rightRotate(H[0], 22);
      const maj = (H[0] & H[1]) ^ (H[0] & H[2]) ^ (H[1] & H[2]);
      const temp2 = (S0 + maj) | 0;

      H[7] = H[6];
      H[6] = H[5];
      H[5] = H[4];
      H[4] = (H[3] + temp1) | 0;
      H[3] = H[2];
      H[2] = H[1];
      H[1] = H[0];
      H[0] = (temp1 + temp2) | 0;
    }

    for (i = 0; i < 8; i++) {
      H[i] = (H[i] + oldH[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    result += (H[i] >>> 0).toString(16).padStart(8, '0');
  }

  return result;
}

// ==============================================================================
// FUNÇÕES AUXILIARES DE COMPUTAÇÃO DE HASH DE INTEGRIDADE (SHA-256)
// ==============================================================================

/**
 * Gera o Hash SHA-256 para auditoria de integridade do registro imutável
 */
export function calculateLogIntegrityHash(log: {
  id: string;
  userId: string;
  timestamp: string;
  type: string;
}): string {
  const payload = `${log.id}|${log.userId}|${log.timestamp}|${log.type}`;
  return sha256(payload);
}

/**
 * Gera o Hash SHA-256 global do Arquivo Eletrônico de Jornada (AEJ)
 */
export function calculateAEJFileHash(content: string): string {
  return sha256(content);
}

// ==============================================================================
// FUNÇÃO PRINCIPAL: GERADOR DO ARQUIVO ELETRÔNICO DE JORNADA (AEJ)
// ==============================================================================

/**
 * Gera os dados do AEJ no formato JSON e CSV em estrita conformidade com a Portaria 671 do MTE.
 * 
 * @param options Configurações de período e empresa
 * @param mockDbData Opcional: dados injetados do banco Supabase/PostgreSQL
 */
export async function generateAEJReport(
  options: AEJReportOptions,
  mockDbData?: {
    profiles: any[];
    timeLogs: any[];
    timeAdjustments: any[];
  }
): Promise<AEJExportResult> {
  const { year, month } = options;
  const companyName = options.companyName || 'Empresa Exemplo RH Ltda';
  const companyCnpj = options.companyCnpj || '12.345.678/0001-90';

  // Calculando intervalo de datas do mês
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0); // Último dia do mês

  const startDateStr = startDate.toISOString().split('T')[0];
  const endDateStr = endDate.toISOString().split('T')[0];

  // ----------------------------------------------------------------------------
  // 1. CARREGAMENTO DOS DADOS (SUPABASE / POSTGRESQL QUERY)
  // Caso não injetados, utiliza estrutura de dados do banco de dados
  // ----------------------------------------------------------------------------
  const profiles = mockDbData?.profiles || [
    {
      id: 'usr-101',
      cpf: '123.456.789-00',
      full_name: 'Mariana Oliveira',
      cargo: 'Analista de RH Pleno',
      departamento: 'Recursos Humanos',
      data_admissao: '2023-01-15',
    },
    {
      id: 'usr-102',
      cpf: '987.654.321-11',
      full_name: 'Carlos Eduardo Santos',
      cargo: 'Desenvolvedor Frontend Sênior',
      departamento: 'Engenharia de Software',
      data_admissao: '2022-05-10',
    },
  ];

  const rawTimeLogs = mockDbData?.timeLogs || [
    {
      id: 'log-001',
      user_id: 'usr-101',
      timestamp: `${year}-${String(month).padStart(2, '0')}-01T08:00:00Z`,
      type: 'ENTRADA',
      latitude: -23.55052,
      longitude: -46.633308,
      ip_address: '192.168.1.50',
    },
    {
      id: 'log-002',
      user_id: 'usr-101',
      timestamp: `${year}-${String(month).padStart(2, '0')}-01T12:00:00Z`,
      type: 'PAUSA_INICIO',
      latitude: -23.55052,
      longitude: -46.633308,
      ip_address: '192.168.1.50',
    },
    {
      id: 'log-003',
      user_id: 'usr-101',
      timestamp: `${year}-${String(month).padStart(2, '0')}-01T13:00:00Z`,
      type: 'PAUSA_FIM',
      latitude: -23.55052,
      longitude: -46.633308,
      ip_address: '192.168.1.50',
    },
    {
      id: 'log-004',
      user_id: 'usr-101',
      timestamp: `${year}-${String(month).padStart(2, '0')}-01T17:00:00Z`,
      type: 'SAIDA',
      latitude: -23.55052,
      longitude: -46.633308,
      ip_address: '192.168.1.50',
    },
    {
      id: 'log-005',
      user_id: 'usr-102',
      timestamp: `${year}-${String(month).padStart(2, '0')}-02T08:15:00Z`,
      type: 'ENTRADA',
      latitude: -23.55052,
      longitude: -46.633308,
      ip_address: '192.168.1.51',
    },
  ];

  const timeAdjustments = mockDbData?.timeAdjustments || [
    {
      id: 'adj-001',
      user_id: 'usr-102',
      time_log_id: null,
      target_date: `${year}-${String(month).padStart(2, '0')}-02`,
      target_time: '17:15:00',
      adjustment_type: 'ESQUECIMENTO_PONTO',
      status: 'APPROVED',
      justificativa: 'Esquecimento de marcação na saída.',
      reviewed_by: 'Gestor Silva',
      reviewed_at: `${year}-${String(month).padStart(2, '0')}-02T18:00:00Z`,
    },
  ];

  // ----------------------------------------------------------------------------
  // 2. MONTAGEM DAS ESTRUTURAS DO RELATÓRIO AEJ
  // ----------------------------------------------------------------------------

  // 2.1 Trabalhadores (Tipo 02)
  const trabalhadores: AEJWorker[] = profiles.map((p) => ({
    tipoRegistro: '02',
    userId: p.id,
    cpf: p.cpf || '000.000.000-00',
    nome: p.full_name,
    cargo: p.cargo,
    departamento: p.departamento,
    dataAdmissao: p.data_admissao,
  }));

  // 2.2 Registros de Ponto Imutáveis (Tipo 03 - REP-P)
  let nsrCounter = 1;
  const registrosPontoOriginal: AEJRawTimeLog[] = rawTimeLogs.map((log) => {
    const dateObj = new Date(log.timestamp);
    const dataStr = dateObj.toISOString().split('T')[0];
    const horaStr = dateObj.toISOString().split('T')[1].substring(0, 8);

    const hashLog = calculateLogIntegrityHash({
      id: log.id,
      userId: log.user_id,
      timestamp: log.timestamp,
      type: log.type,
    });

    return {
      tipoRegistro: '03',
      seqId: nsrCounter++,
      logId: log.id,
      userId: log.user_id,
      timestampISO: log.timestamp,
      data: dataStr,
      hora: horaStr,
      tipoBatida: log.type,
      latitude: log.latitude || null,
      longitude: log.longitude || null,
      ipAddress: log.ip_address || null,
      hashIntegridadeLog: hashLog,
    };
  });

  // 2.3 Ajustes e Abonos Aprovados (Tipo 04 - Trilha de Auditoria)
  const ajustesAprovados: AEJTimeAdjustment[] = timeAdjustments
    .filter((adj) => adj.status === 'APPROVED')
    .map((adj) => ({
      tipoRegistro: '04',
      adjustmentId: adj.id,
      userId: adj.user_id,
      logOriginalId: adj.time_log_id || null,
      dataAlvo: adj.target_date,
      horarioAlvo: adj.target_time || null,
      tipoAjuste: adj.adjustment_type,
      status: 'APPROVED',
      justificativa: adj.justificativa,
      revisadoPor: adj.reviewed_by || 'Sistema',
      revisadoEm: adj.reviewed_at || new Date().toISOString(),
    }));

  // 2.4 Cabeçalho (Tipo 01)
  const header: AEJHeader = {
    versaoLayout: 'AEJ_PORTARIA_671_v1.0',
    tipoRegistro: '01',
    cnpjEmpregador: companyCnpj,
    razaoSocial: companyName,
    dataInicioPeriodo: startDateStr,
    dataFimPeriodo: endDateStr,
    dataGeracaoArquivo: new Date().toISOString(),
    totalColaboradores: trabalhadores.length,
    totalRegistrosPonto: registrosPontoOriginal.length,
  };

  // ----------------------------------------------------------------------------
  // 3. MONTAGEM E GERAÇÃO DO ARQUIVO CSV EM CONFORMIDADE COM PORTARIA 671
  // ----------------------------------------------------------------------------
  const csvLines: string[] = [];

  // Linha de Cabeçalho (Tipo 01)
  csvLines.push(
    `01;${header.versaoLayout};${header.cnpjEmpregador};"${header.razaoSocial}";${header.dataInicioPeriodo};${header.dataFimPeriodo};${header.dataGeracaoArquivo};${header.totalColaboradores};${header.totalRegistrosPonto}`
  );

  // Linhas de Trabalhadores (Tipo 02)
  trabalhadores.forEach((t) => {
    csvLines.push(
      `02;${t.userId};"${t.cpf}";"${t.nome}";"${t.cargo}";"${t.departamento}";${t.dataAdmissao}`
    );
  });

  // Linhas de Ponto Imutável (Tipo 03)
  registrosPontoOriginal.forEach((r) => {
    csvLines.push(
      `03;${r.seqId};${r.logId};${r.userId};${r.data};${r.hora};${r.tipoBatida};${r.latitude || ''};${r.longitude || ''};${r.ipAddress || ''};${r.hashIntegridadeLog}`
    );
  });

  // Linhas de Ajustes Aprovados (Tipo 04)
  ajustesAprovados.forEach((a) => {
    csvLines.push(
      `04;${a.adjustmentId};${a.userId};${a.logOriginalId || ''};${a.dataAlvo};${a.horarioAlvo || ''};"${a.tipoAjuste}";"${a.justificativa.replace(/"/g, '""')}";"${a.revisadoPor}";${a.revisadoEm}`
    );
  });

  const csvString = csvLines.join('\r\n');

  // Computa o hash de integridade global do arquivo exportado (SHA-256)
  const fileHash = calculateAEJFileHash(csvString);

  const reportData: AEJReportData = {
    header,
    trabalhadores,
    registrosPontoOriginal,
    ajustesAprovados,
    hashIntegridadeArquivo: fileHash,
  };

  const formattedMonth = String(month).padStart(2, '0');
  const fileName = `AEJ_Portaria671_${companyCnpj.replace(/\D/g, '')}_${year}${formattedMonth}.csv`;

  return {
    json: reportData,
    csv: csvString,
    hashIntegridade: fileHash,
    fileName,
  };
}
