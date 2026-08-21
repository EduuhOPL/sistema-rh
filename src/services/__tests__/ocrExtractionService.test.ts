import { describe, it, expect } from 'vitest';
import { isValidCPF, isValidPIS, processDocumentOCR } from '../ocrExtractionService';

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

  it('deve extrair campos de CNH e validar QR Code Vio/Denatran', async () => {
    const dummyFile = new File(['dummy_content'], 'cnh_carlos_eduardo.jpg', { type: 'image/jpeg' });
    const result = await processDocumentOCR(dummyFile, 'CNH');

    expect(result.documentType).toBe('CNH');
    expect(result.fullName).toContain('Carlos Eduardo');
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
    expect(result.fullName).toContain('Mariana Oliveira');
    expect(result.qrValidation?.hasQRCode).toBe(true);
    expect(result.qrValidation?.issuer).toContain('ICP-Brasil');
  });
});
