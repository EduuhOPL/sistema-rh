import { describe, expect, it } from 'vitest';
import { scrubEvent } from '../sentry';

describe('scrubEvent (LGPD: nada de dado pessoal no Sentry)', () => {
  it('mantem so o id do usuario', () => {
    const e = scrubEvent({ user: { id: 'u1', email: 'a@b.com', ip_address: '1.2.3.4', username: 'x' } });
    expect(e.user).toEqual({ id: 'u1' });
  });

  it('remove cookies, cabecalhos, corpo e query string da requisicao', () => {
    const e = scrubEvent({
      request: { url: 'https://app.com/folha?cpf=123#x', cookies: { a: 'b' }, headers: { Authorization: 'Bearer t' }, data: { cpf: '1' } },
    });
    expect(e.request).toEqual({ url: 'https://app.com/folha' });
  });

  it('nao quebra em evento sem usuario nem requisicao', () => {
    expect(scrubEvent({ message: 'x' })).toEqual({ message: 'x' });
  });
});
