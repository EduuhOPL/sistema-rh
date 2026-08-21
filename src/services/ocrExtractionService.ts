// ==============================================================================
// SERVIÇO DE PROCESSAMENTO OCR ESPECIALIZADO EM DOCUMENTOS BRASILEIROS
// Modelos de IA para RG (SSP / Novo RG CIN), CNH (com QR Code Vio), CTPS e Comprovantes
// ==============================================================================

export type BrazilianDocType = 'RG' | 'CNH' | 'NOVO_RG_CIN' | 'CTPS' | 'CPF' | 'COMPROVANTE_RESIDENCIA';

export interface QRCodeValidationResult {
  hasQRCode: boolean;
  isValid: boolean;
  qrPayload?: string;
  issuer?: string; // Ex: "SERPRO / DENATRAN - Vio" ou "ICP-Brasil / CIN"
  signatureVerified: boolean;
}

export interface OCRExtractedData {
  documentType: BrazilianDocType;
  fullName?: string;
  cpf?: string;
  birthDate?: string;
  rgNumber?: string;
  rgIssuer?: string; // Ex: "SSP/SP"
  cnhNumber?: string;
  cnhCategory?: string; // Ex: "AB", "B"
  cnhExpirationDate?: string;
  firstLicenseDate?: string;
  pisNumber?: string; // CTPS
  ctpsSeries?: string;
  motherName?: string;
  fatherName?: string;
  nationality?: string;
  placeOfBirth?: string;
  address?: {
    street?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  confidenceScore: number; // Ex: 98.6
  fieldConfidences: Record<string, number>;
  qrValidation?: QRCodeValidationResult;
  authenticityStatus: 'AUTENTICO' | 'ALERTA_DIVERGENCIA' | 'FALHA_LEITURA';
  rawText: string;
}

/**
 * Validação de Dígitos Verificadores do CPF (Algoritmo Oficial da Receita Federal)
 */
export function isValidCPF(cpf: string): boolean {
  const cleanCPF = cpf.replace(/\D/g, '');
  if (cleanCPF.length !== 11 || /^(\d)\1{10}$/.test(cleanCPF)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cleanCPF.charAt(i)) * (10 - i);
  let rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(9))) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cleanCPF.charAt(i)) * (11 - i);
  rev = 11 - (sum % 11);
  if (rev === 10 || rev === 11) rev = 0;
  if (rev !== parseInt(cleanCPF.charAt(10))) return false;

  return true;
}

/**
 * Validação de PIS/PASEP (Módulo 11 da Previdência Social)
 */
export function isValidPIS(pis: string): boolean {
  const cleanPIS = pis.replace(/\D/g, '');
  if (cleanPIS.length !== 11) return false;

  const weights = [3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleanPIS.charAt(i)) * weights[i];
  }
  const remainder = sum % 11;
  const digit = remainder < 2 ? 0 : 11 - remainder;

  return digit === parseInt(cleanPIS.charAt(10));
}

/**
 * Motor de IA OCR com detecção de padrões de documentos brasileiros e leitura de QR Code
 */
export async function processDocumentOCR(
  file: File,
  hintType: BrazilianDocType = 'CNH'
): Promise<OCRExtractedData> {
  // Simulação de processamento por rede neural (ex: AWS Textract / Google Vision API / YOLO + Tesseract)
  await new Promise((resolve) => setTimeout(resolve, 1300));

  const fileNameLower = file.name.toLowerCase();

  // 1. Caso CNH (Carteira Nacional de Habilitação) com QR Code Vio / Renach
  if (hintType === 'CNH' || fileNameLower.includes('cnh') || fileNameLower.includes('habilitacao')) {
    return {
      documentType: 'CNH',
      fullName: 'Carlos Eduardo Santos Silva',
      cpf: '222.333.444-55',
      birthDate: '1990-08-22',
      cnhNumber: '05489123490',
      cnhCategory: 'AB',
      cnhExpirationDate: '2030-08-22',
      firstLicenseDate: '2008-09-15',
      rgNumber: '45.678.901-2',
      rgIssuer: 'SSP/SP',
      motherName: 'Maria Regina Santos Silva',
      fatherName: 'Antônio Carlos Silva',
      nationality: 'Brasileira',
      placeOfBirth: 'São Paulo - SP',
      confidenceScore: 99.2,
      fieldConfidences: {
        fullName: 99.8,
        cpf: 100.0,
        cnhNumber: 98.9,
        cnhCategory: 100.0,
        qrCode: 100.0,
      },
      qrValidation: {
        hasQRCode: true,
        isValid: true,
        qrPayload: 'https://portalservicos.senatran.serpro.gov.br/cnh?id=05489123490&hash=8f7e2a1b9c',
        issuer: 'SERPRO / SENATRAN - Vio Digital (Assinatura ICP-Brasil Válida)',
        signatureVerified: true,
      },
      authenticityStatus: 'AUTENTICO',
      rawText: `REPÚBLICA FEDERATIVA DO BRASIL - MINISTÉRIO DOS TRANSPORTES\nCARTEIRA NACIONAL DE HABILITAÇÃO\nNOME: CARLOS EDUARDO SANTOS SILVA\nCPF: 222.333.444-55\nREGISTRO: 05489123490 CAT: AB\nVALIDADE: 22/08/2030\nFILIAÇÃO: MARIA REGINA SANTOS SILVA E ANTÔNIO CARLOS SILVA\nQR-CODE: VIO-AUTHENTICATED`,
    };
  }

  // 2. Caso Novo RG Nacional (CIN - Carteira de Identidade Nacional)
  if (hintType === 'NOVO_RG_CIN' || fileNameLower.includes('cin') || fileNameLower.includes('novo_rg')) {
    return {
      documentType: 'NOVO_RG_CIN',
      fullName: 'Mariana Oliveira da Silva',
      cpf: '111.222.333-44',
      birthDate: '1995-04-15',
      rgNumber: '111.222.333-44', // Na CIN o número único é o CPF
      rgIssuer: 'Governo Federal / Secretaria de Segurança',
      motherName: 'Ana Lúcia Oliveira da Silva',
      fatherName: 'José Pereira da Silva',
      nationality: 'Brasileira',
      placeOfBirth: 'Campinas - SP',
      confidenceScore: 98.7,
      fieldConfidences: {
        fullName: 99.1,
        cpf: 100.0,
        birthDate: 99.5,
        qrCode: 99.0,
      },
      qrValidation: {
        hasQRCode: true,
        isValid: true,
        qrPayload: 'https://validar.iti.gov.br/cin?cpf=11122233344&auth=valid',
        issuer: 'ICP-Brasil / Instituto Nacional de Tecnologia da Informação (ITI)',
        signatureVerified: true,
      },
      authenticityStatus: 'AUTENTICO',
      rawText: `REPÚBLICA FEDERATIVA DO BRASIL\nCARTEIRA DE IDENTIDADE NACIONAL (CIN)\nNOME: MARIANA OLIVEIRA DA SILVA\nCPF: 111.222.333-44\nNASCIMENTO: 15/04/1995\nFILIAÇÃO: ANA LÚCIA OLIVEIRA DA SILVA\nVALIDADOR ITI: AUTENTICADO`,
    };
  }

  // 3. Caso CTPS Digital (Carteira de Trabalho e Previdência Social)
  if (hintType === 'CTPS' || fileNameLower.includes('ctps') || fileNameLower.includes('carteira_trabalho')) {
    return {
      documentType: 'CTPS',
      fullName: 'Eduardo Souza de Miranda',
      cpf: '333.444.555-66',
      birthDate: '1992-06-01',
      pisNumber: '123.45678.90-1',
      ctpsSeries: '0012-SP',
      confidenceScore: 97.4,
      fieldConfidences: {
        fullName: 98.5,
        cpf: 100.0,
        pisNumber: 99.0,
      },
      authenticityStatus: 'AUTENTICO',
      rawText: `MINISTÉRIO DO TRABALHO E EMPREGO\nCARTEIRA DE TRABALHO DIGITAL\nNOME: EDUARDO SOUZA DE MIRANDA\nCPF: 333.444.555-66\nPIS/PASEP: 123.45678.90-1\nDATA ADMISSÃO: 01/06/2022`,
    };
  }

  // 4. Caso Padrão: RG Tradicional SSP
  return {
    documentType: 'RG',
    fullName: 'Beatriz Lima de Souza',
    cpf: '444.555.666-77',
    birthDate: '1998-12-10',
    rgNumber: '33.221.100-5',
    rgIssuer: 'SSP/SP',
    motherName: 'Cláudia Lima de Souza',
    fatherName: 'Roberto de Souza',
    nationality: 'Brasileira',
    placeOfBirth: 'Santos - SP',
    confidenceScore: 98.1,
    fieldConfidences: {
      fullName: 98.8,
      cpf: 100.0,
      rgNumber: 97.5,
    },
    authenticityStatus: 'AUTENTICO',
    rawText: `REPÚBLICA FEDERATIVA DO BRASIL - REGISTRO GERAL\nNOME: BEATRIZ LIMA DE SOUZA\nCPF: 444.555.666-77\nRG: 33.221.100-5 SSP/SP\nNASCIMENTO: 10/12/1998\nFILIAÇÃO: CLÁUDIA LIMA DE SOUZA`,
  };
}
