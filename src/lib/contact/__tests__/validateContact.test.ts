import { describe, expect, it } from 'vitest';
import { ContactValues, validateContact } from '../validateContact';

const ok: ContactValues = {
  name: 'Maria Souza',
  email: 'maria@empresa.com.br',
  phone: '',
  company: 'Empresa Exemplo',
  employeesRange: '16 a 50',
  message: '',
  consent: true,
};

describe('validateContact', () => {
  it('aceita um formulario valido (telefone e mensagem sao opcionais)', () => {
    expect(validateContact(ok)).toEqual({});
  });

  it('exige nome, empresa, e-mail valido, faixa e consentimento', () => {
    const errors = validateContact({ ...ok, name: ' ', company: '', email: 'sem-arroba', employeesRange: '', consent: false });
    expect(Object.keys(errors).sort()).toEqual(['company', 'consent', 'email', 'employeesRange', 'name']);
  });

  it('recusa faixa fora da lista e mensagem gigante', () => {
    expect(validateContact({ ...ok, employeesRange: '1 a 2' }).employeesRange).toBeTruthy();
    expect(validateContact({ ...ok, message: 'x'.repeat(2001) }).message).toBeTruthy();
  });
});
