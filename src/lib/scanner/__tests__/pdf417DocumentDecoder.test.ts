import { describe, it, expect } from 'vitest';
import { PDF417DocumentDecoder } from '../pdf417DocumentDecoder';

describe('Decodificador Matemático PDF417 de CNH (PDF417DocumentDecoder)', () => {
  it('deve decodificar payload oficial SENATRAN do verso da CNH', () => {
    const rawPayload = `SENATRAN|BR|CNH|04892184910|CARLOS EDUARDO SILVA|12345678909|15/05/1992|AB|10/08/2032|MARIA SILVA|JOSE SILVA|SP`;
    const result = PDF417DocumentDecoder.decodeCNHBarcodePayload(rawPayload);

    expect(result.nome).toBe('CARLOS EDUARDO SILVA');
    expect(result.cpf).toBe('123.456.789-09');
    expect(result.cpfValido).toBe(true);
    expect(result.dataNascimento).toBe('1992-05-15');
    expect(result.categoria).toBe('AB');
    expect(result.validade).toBe('2032-08-10');
  });

  it('deve lançar erro se o payload for vazio', () => {
    expect(() => PDF417DocumentDecoder.decodeCNHBarcodePayload('')).toThrow('Payload PDF417 vazio');
  });
});
