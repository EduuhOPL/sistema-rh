import { describe, it, expect } from 'vitest';
import {
  validateCPF,
  validatePIS,
  validateCNPJ,
  formatCPF,
  formatPIS,
  formatPhone,
} from '../validators';

describe('Algoritmos de Validação de Documentos (CPF, PIS, CNPJ)', () => {

  describe('validateCPF', () => {
    it('deve validar CPFs válidos conhecidos', () => {
      // CPFs válidos de teste
      expect(validateCPF('52998224725')).toBe(true);
      expect(validateCPF('11144477735')).toBe(true);
    });

    it('deve rejeitar CPFs com dígitos verificadores incorretos', () => {
      expect(validateCPF('12345678900')).toBe(false);
      expect(validateCPF('11122233344')).toBe(false);
    });

    it('deve rejeitar sequências de números iguais', () => {
      expect(validateCPF('00000000000')).toBe(false);
      expect(validateCPF('11111111111')).toBe(false);
      expect(validateCPF('99999999999')).toBe(false);
    });

    it('deve rejeitar CPFs com tamanho diferente de 11 dígitos', () => {
      expect(validateCPF('12345')).toBe(false);
      expect(validateCPF('123456789012')).toBe(false);
    });
  });

  describe('validatePIS', () => {
    it('deve validar PIS/PASEP válido', () => {
      expect(validatePIS('12019942730')).toBe(true);
    });

    it('deve rejeitar PIS inválido', () => {
      expect(validatePIS('12345678901')).toBe(false);
    });
  });

  describe('validateCNPJ', () => {
    it('deve validar CNPJ válido', () => {
      expect(validateCNPJ('11.222.333/0001-81')).toBe(true);
    });

    it('deve rejeitar CNPJ inválido', () => {
      expect(validateCNPJ('11.222.333/0001-00')).toBe(false);
    });
  });

  describe('Formatadores de Máscaras de Entrada', () => {
    it('deve formatar máscara de CPF corretamente', () => {
      expect(formatCPF('52998224725')).toBe('529.982.247-25');
    });

    it('deve formatar máscara de Telefone corretamente', () => {
      expect(formatPhone('11987654321')).toBe('(11) 98765-4321');
    });
  });
});
