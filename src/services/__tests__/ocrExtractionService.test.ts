import { describe, it, expect } from 'vitest';
import {
  isValidCPF,
  isValidPIS,
  parseDocumentText,
  processDocumentOCR,
} from '../ocrExtractionService';

describe('Serviço de OCR Especializado em Documentos Brasileiros', () => {
  it('deve validar corretamente CPFs válidos e inválidos pelo algoritmo oficial da Receita', () => {
    // CPFs com dígitos verificadores matematicamente válidos
    expect(isValidCPF('111.444.777-35')).toBe(true);
    expect(isValidCPF('529.982.247-25')).toBe(true);

    // CPFs inválidos ou sequenciais
    expect(isValidCPF('111.111.111-11')).toBe(false);
    expect(isValidCPF('123.456.789-00')).toBe(false);
    expect(isValidCPF('999.999.999-99')).toBe(false);
  });

  it('deve validar corretamente números de PIS/PASEP pelo Módulo 11', () => {
    expect(isValidPIS('120.45678.90-9')).toBe(false);
    expect(isValidPIS('170.33259.50-4')).toBe(true);
  });

  it('deve parsear texto de CNH extraindo categoria, validade e filiação', () => {
    const rawText = `REPÚBLICA FEDERATIVA DO BRASIL - MINISTÉRIO DOS TRANSPORTES
CARTEIRA NACIONAL DE HABILITAÇÃO
NOME: CARLOS EDUARDO SILVA
CPF: 529.982.247-25
REGISTRO: 05489123490 CAT: AB
VALIDADE: 22/08/2030
FILIAÇÃO: MARIA REGINA SILVA E ANTÔNIO SILVA`;

    const parsed = parseDocumentText(rawText, undefined, 'CNH');
    expect(parsed.documentType).toBe('CNH');
    expect(parsed.fullName).toBe('CARLOS EDUARDO SILVA');
    expect(parsed.cpf).toBe('529.982.247-25');
    expect(parsed.cnhCategory).toBe('AB');
    expect(parsed.cnhNumber).toBe('05489123490');
    expect(parsed.motherName).toBe('MARIA REGINA SILVA');
    expect(parsed.fatherName).toBe('ANTÔNIO SILVA');
    expect(parsed.authenticityStatus).toBe('AUTENTICO');
  });

  it('deve identificar alerta de divergência quando CPF for inválido', () => {
    const rawText = `REPÚBLICA FEDERATIVA DO BRASIL
NOME: JOAO DA SILVA
CPF: 123.456.789-00
RG: 12.345.678-9 SSP/SP`;

    const parsed = parseDocumentText(rawText);
    expect(parsed.authenticityStatus).toBe('ALERTA_DIVERGENCIA');
  });

  it('deve extrair campos de CNH e validar QR Code Vio/Denatran', async () => {
    const dummyFile = new File(['dummy_content'], 'cnh_carlos_eduardo.jpg', { type: 'image/jpeg' });
    const result = await processDocumentOCR(dummyFile, 'CNH');

    expect(result.documentType).toBe('CNH');
    expect(result.fullName).toContain('CARLOS EDUARDO');
    expect(result.cnhCategory).toBe('AB');
    expect(result.qrValidation?.hasQRCode).toBe(true);
    expect(result.qrValidation?.isValid).toBe(true);
    expect(result.qrValidation?.signatureVerified).toBe(true);
    expect(result.authenticityStatus).toBe('AUTENTICO');
  });

  it('deve extrair campos do Novo RG Nacional (CIN) com emissor ICP-Brasil ITI', async () => {
    const dummyFile = new File(['dummy_content'], 'novo_rg_cin_mariana.png', { type: 'image/png' });
    const result = await processDocumentOCR(dummyFile, 'NOVO_RG_CIN');

    expect(result.documentType).toBe('NOVO_RG_CIN');
    expect(result.fullName).toContain('MARIANA OLIVEIRA');
    expect(result.qrValidation?.hasQRCode).toBe(true);
    expect(result.qrValidation?.issuer).toContain('ICP-Brasil');
  });
});
