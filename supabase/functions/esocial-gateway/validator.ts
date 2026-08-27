// ==============================================================================
// VALIDADOR ESTRUTURAL E DE CONFORMIDADE XSD DO ESOCIAL (v_S_01_02_00)
// ==============================================================================

import { ESocialEventType, ValidationIssue, XsdValidationResult } from './types.ts';

const NS_S2200 = 'http://www.esocial.gov.br/schema/evt/evtAdmissao/v_S_01_02_00';
const NS_S1200 = 'http://www.esocial.gov.br/schema/evt/evtRemun/v_S_01_02_00';

const REGEX_EVENT_ID = /^ID[12][0-9]{8,14}[0-9]{20}$/;
const REGEX_CPF = /^[0-9]{11}$/;
const REGEX_CNPJ = /^[0-9]{8,14}$/;
const REGEX_DATE = /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/;
const REGEX_PER_APUR = /^[2][0][0-9]{2}-(0[1-9]|1[0-2])$/;
const REGEX_DECIMAL = /^[0-9]+(\.[0-9]{1,2})?$/;

/**
 * Extrai o conteúdo em texto de uma tag XML simples (não aninhada).
 */
function extractTagValue(xml: string, tagName: string): string | null {
  const regex = new RegExp(`<${tagName}[^>]*>([^<]+)<\/${tagName}>`, 'i');
  const match = xml.match(regex);
  return match ? match[1].trim() : null;
}

/**
 * Valida um XML de evento do eSocial contra as regras oficiais do XSD.
 */
export function validateESocialXml(
  xml: string,
  expectedEventType?: ESocialEventType
): XsdValidationResult {
  const issues: ValidationIssue[] = [];
  const now = new Date().toISOString();

  if (!xml || xml.trim().length === 0) {
    return {
      valid: false,
      schemaNamespace: '',
      schemaVersion: 'v_S_01_02_00',
      issues: [{ field: 'xml', message: 'Conteúdo XML vazio ou nulo.', severity: 'ERROR' }],
      validatedAt: now,
    };
  }

  // 1. Verificação do Cabeçalho XML
  if (!xml.includes('<?xml')) {
    issues.push({
      field: 'prolog',
      message: 'Declaração XML <?xml version="1.0" encoding="UTF-8"?> ausente.',
      severity: 'WARNING',
    });
  }

  // 2. Determinação do Tipo de Evento
  const isS2200 = xml.includes('<evtAdmissao') || expectedEventType === 'S-2200';
  const isS1200 = xml.includes('<evtRemun') || expectedEventType === 'S-1200';

  if (!isS2200 && !isS1200) {
    issues.push({
      field: 'root',
      message: 'Tipo de evento não suportado para validação XSD (suportados: S-2200 e S-1200).',
      severity: 'ERROR',
    });
    return {
      valid: false,
      schemaNamespace: 'unknown',
      schemaVersion: 'v_S_01_02_00',
      issues,
      validatedAt: now,
    };
  }

  const expectedNamespace = isS2200 ? NS_S2200 : NS_S1200;
  const eventTag = isS2200 ? 'evtAdmissao' : 'evtRemun';

  // 3. Validação do Namespace Oficial no nó <eSocial>
  if (!xml.includes(expectedNamespace)) {
    issues.push({
      field: 'xmlns',
      message: `Namespace oficial ausente ou inválido. Esperado: "${expectedNamespace}"`,
      severity: 'ERROR',
    });
  }

  // 4. Validação do Atributo Id (TS_Id: ID + tpInsc + nrInsc + timestamp + seq = 36 caracteres)
  const idMatch = xml.match(new RegExp(`<${eventTag}[^>]*Id=["']([^"']+)["']`, 'i'));
  if (!idMatch || !idMatch[1]) {
    issues.push({
      field: `${eventTag}.Id`,
      message: `Atributo "Id" obrigatório não encontrado na tag <${eventTag}>.`,
      severity: 'ERROR',
    });
  } else {
    const eventId = idMatch[1];
    if (!REGEX_EVENT_ID.test(eventId)) {
      issues.push({
        field: `${eventTag}.Id`,
        message: `Atributo Id "${eventId}" não atende ao padrão regex XSD TS_Id (^ID[12][0-9]{8,14}[0-9]{20}$).`,
        severity: 'ERROR',
      });
    }
  }

  // 5. Validação dos Nós Comuns (<ideEvento> e <ideEmpregador>)
  const tpAmb = extractTagValue(xml, 'tpAmb');
  if (!tpAmb || !['1', '2'].includes(tpAmb)) {
    issues.push({
      field: 'ideEvento.tpAmb',
      message: 'Campo <tpAmb> obrigatório inválido (esperado 1=Produção ou 2=Homologação).',
      severity: 'ERROR',
    });
  }

  const procEmi = extractTagValue(xml, 'procEmi');
  if (!procEmi || !['1', '2', '3', '4'].includes(procEmi)) {
    issues.push({
      field: 'ideEvento.procEmi',
      message: 'Campo <procEmi> obrigatório inválido (esperado 1 a 4).',
      severity: 'ERROR',
    });
  }

  const verProc = extractTagValue(xml, 'verProc');
  if (!verProc || verProc.length === 0 || verProc.length > 20) {
    issues.push({
      field: 'ideEvento.verProc',
      message: 'Campo <verProc> obrigatório (tamanho 1 a 20 caracteres).',
      severity: 'ERROR',
    });
  }

  const tpInsc = extractTagValue(xml, 'tpInsc');
  if (!tpInsc || !['1', '2', '3', '4'].includes(tpInsc)) {
    issues.push({
      field: 'ideEmpregador.tpInsc',
      message: 'Campo <tpInsc> obrigatório inválido (esperado 1=CNPJ ou 2=CPF).',
      severity: 'ERROR',
    });
  }

  const nrInsc = extractTagValue(xml, 'nrInsc');
  if (!nrInsc || !REGEX_CNPJ.test(nrInsc)) {
    issues.push({
      field: 'ideEmpregador.nrInsc',
      message: `Número de inscrição do empregador <nrInsc> inválido: "${nrInsc || ''}". Deve conter entre 8 e 14 dígitos numéricos.`,
      severity: 'ERROR',
    });
  }

  // 6. Validação Específica do Evento S-2200 (Admissão)
  if (isS2200) {
    const cpfTrab = extractTagValue(xml, 'cpfTrab');
    if (!cpfTrab || !REGEX_CPF.test(cpfTrab)) {
      issues.push({
        field: 'trabalhador.cpfTrab',
        message: `CPF do trabalhador <cpfTrab> inválido: "${cpfTrab || ''}". Deve conter exatamente 11 dígitos.`,
        severity: 'ERROR',
      });
    }

    const nmTrab = extractTagValue(xml, 'nmTrab');
    if (!nmTrab || nmTrab.length < 2) {
      issues.push({
        field: 'trabalhador.nmTrab',
        message: 'Nome do trabalhador <nmTrab> ausente ou muito curto.',
        severity: 'ERROR',
      });
    }

    const dtNascto = extractTagValue(xml, 'dtNascto');
    if (!dtNascto || !REGEX_DATE.test(dtNascto)) {
      issues.push({
        field: 'trabalhador.nascimento.dtNascto',
        message: `Data de nascimento <dtNascto> inválida: "${dtNascto || ''}". Formato esperado: YYYY-MM-DD.`,
        severity: 'ERROR',
      });
    }

    const matricula = extractTagValue(xml, 'matricula');
    if (!matricula || matricula.length === 0) {
      issues.push({
        field: 'vinculo.matricula',
        message: 'Matrícula do trabalhador <matricula> é obrigatória.',
        severity: 'ERROR',
      });
    }

    const dtAdm = extractTagValue(xml, 'dtAdm');
    if (!dtAdm || !REGEX_DATE.test(dtAdm)) {
      issues.push({
        field: 'vinculo.infoRegimeTrab.infoCLT.dtAdm',
        message: `Data de admissão <dtAdm> inválida: "${dtAdm || ''}". Formato esperado: YYYY-MM-DD.`,
        severity: 'ERROR',
      });
    }

    const vrSalFx = extractTagValue(xml, 'vrSalFx');
    if (!vrSalFx || !REGEX_DECIMAL.test(vrSalFx)) {
      issues.push({
        field: 'vinculo.infoContrato.remuneracao.vrSalFx',
        message: `Salário fixo <vrSalFx> inválido: "${vrSalFx || ''}". Formato decimal esperado (ex: 1500.00).`,
        severity: 'ERROR',
      });
    }
  }

  // 7. Validação Específica do Evento S-1200 (Remuneração)
  if (isS1200) {
    const perApur = extractTagValue(xml, 'perApur');
    if (!perApur || !REGEX_PER_APUR.test(perApur)) {
      issues.push({
        field: 'ideEvento.perApur',
        message: `Período de apuração <perApur> inválido: "${perApur || ''}". Formato esperado: YYYY-MM.`,
        severity: 'ERROR',
      });
    }

    const indRetif = extractTagValue(xml, 'indRetif');
    if (!indRetif || !['1', '2'].includes(indRetif)) {
      issues.push({
        field: 'ideEvento.indRetif',
        message: 'Campo <indRetif> obrigatório inválido (esperado 1=Original ou 2=Retificador).',
        severity: 'ERROR',
      });
    }

    const cpfTrab = extractTagValue(xml, 'cpfTrab');
    if (!cpfTrab || !REGEX_CPF.test(cpfTrab)) {
      issues.push({
        field: 'ideTrabalhador.cpfTrab',
        message: `CPF do trabalhador <cpfTrab> inválido: "${cpfTrab || ''}".`,
        severity: 'ERROR',
      });
    }

    if (!xml.includes('<dmDev>')) {
      issues.push({
        field: 'dmDev',
        message: 'Demonstrativo de valores <dmDev> ausente no evento de remuneração.',
        severity: 'ERROR',
      });
    }

    if (!xml.includes('<itensRemun>')) {
      issues.push({
        field: 'dmDev.infoPerApur.ideEstabLot.remunPerApur.itensRemun',
        message: 'Itens de remuneração <itensRemun> ausentes. A folha deve conter ao menos 1 rubrica.',
        severity: 'ERROR',
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'ERROR');

  return {
    valid: !hasErrors,
    schemaNamespace: expectedNamespace,
    schemaVersion: 'v_S_01_02_00',
    issues,
    validatedAt: now,
  };
}
