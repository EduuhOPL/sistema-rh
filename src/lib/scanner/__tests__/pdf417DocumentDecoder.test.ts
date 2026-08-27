import { describe, it, expect } from 'vitest';
import { PDF417DocumentDecoder } from '../pdf417DocumentDecoder';

describe('Decodificador Matemático PDF417 de CNH (PDF417DocumentDecoder)', () => {
  const sampleCNHPayload = `SENATRAN|BR|CNH|04892184910|CARLOS EDUARDO SILVA|12345678909|15/05/1992|AB|10/08/2032|MARIA SILVA|JOSE SILVA|SP`;

  it('deve decodificar payload oficial SENATRAN do verso da CNH', () => {
    const result = PDF417DocumentDecoder.decodeCNHBarcodePayload(sampleCNHPayload);

    expect(result.nome).toBe('CARLOS EDUARDO SILVA');
    expect(result.cpf).toBe('123.456.789-09');
    expect(result.cpfValido).toBe(true);
    expect(result.dataNascimento).toBe('1992-05-15');
    expect(result.categoria).toBe('AB');
    expect(result.validade).toBe('2032-08-10');
    expect(result.filiacaoMae).toBe('MARIA SILVA');
    expect(result.filiacaoPai).toBe('JOSE SILVA');
    expect(result.ufEmissao).toBe('SP');
  });

  it('deve lançar erro se o payload for vazio', () => {
    expect(() => PDF417DocumentDecoder.decodeCNHBarcodePayload('')).toThrow('Payload PDF417 vazio');
  });

  it('deve decodificar via scanImageAndDecodePDF417 quando fornecido payload ou string', async () => {
    const result = await PDF417DocumentDecoder.scanImageAndDecodePDF417(sampleCNHPayload);
    expect(result.nome).toBe('CARLOS EDUARDO SILVA');
    expect(result.cpf).toBe('123.456.789-09');
  });

  it('deve lançar erro claro quando a imagem não contém código de barras PDF417', async () => {
    const blankImageData = {
      width: 60,
      height: 60,
      data: new Uint8ClampedArray(60 * 60 * 4), // Imagem toda preta/vazia
    };

    await expect(
      PDF417DocumentDecoder.scanImageAndDecodePDF417(blankImageData as any)
    ).rejects.toThrow('Nenhum código de barras PDF417 detectado na imagem');
  });
});
