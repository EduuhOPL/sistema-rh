// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { encryptPinWithKey, decryptPinWithKey } from '../offlineStorage';

const newKey = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

describe('cifra do PIN da fila offline', () => {
  it('cifra e decifra o PIN, e o texto cifrado nao contem o PIN', async () => {
    const key = await newKey();
    const enc = await encryptPinWithKey(key, '4821');
    expect(await decryptPinWithKey(key, enc)).toBe('4821');
    expect(new TextDecoder().decode(enc.data)).not.toContain('4821');
  });

  it('gera IV diferente a cada cifra e nao decifra com outra chave', async () => {
    const key = await newKey();
    const a = await encryptPinWithKey(key, '1111');
    const b = await encryptPinWithKey(key, '1111');
    expect(Buffer.from(a.iv).equals(Buffer.from(b.iv))).toBe(false);
    await expect(decryptPinWithKey(await newKey(), a)).rejects.toBeTruthy();
  });
});
