import { describe, expect, it } from 'vitest';
import { validateNewPassword } from '../password';

describe('validateNewPassword', () => {
  it('recusa senha curta', () => expect(validateNewPassword('abc123', 'abc123')).toMatch(/pelo menos/));
  it('exige letras e numeros', () => {
    expect(validateNewPassword('abcdefghijkl', 'abcdefghijkl')).toMatch(/letras e números/);
    expect(validateNewPassword('123456789012', '123456789012')).toMatch(/letras e números/);
  });
  it('exige confirmacao igual', () => expect(validateNewPassword('senhaforte123', 'senhaforte124')).toMatch(/confirmação/));
  it('aceita senha valida', () => expect(validateNewPassword('senhaforte123', 'senhaforte123')).toBeNull());
});
