import { describe, expect, it } from 'vitest';
import { maskCnpj } from '../cnpj';
import { validateCNPJ } from '../validators';

describe('maskCnpj', () => {
  it('aplica a mascara enquanto digita', () => {
    expect(maskCnpj('11')).toBe('11');
    expect(maskCnpj('112223')).toBe('11.222.3');
    expect(maskCnpj('11222333000181')).toBe('11.222.333/0001-81');
  });
  it('ignora letras e excesso de digitos', () => {
    expect(maskCnpj('11.222.333/0001-81999')).toBe('11.222.333/0001-81');
    expect(maskCnpj('ab')).toBe('');
  });
});

describe('validateCNPJ (mesmos casos do SQL is_valid_cnpj)', () => {
  it('aceita CNPJ valido e recusa invalido/repetido', () => {
    expect(validateCNPJ('11.222.333/0001-81')).toBe(true);
    expect(validateCNPJ('11.222.333/0001-82')).toBe(false);
    expect(validateCNPJ('11.111.111/1111-11')).toBe(false);
  });
});
