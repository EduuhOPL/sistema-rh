import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock Web Crypto API para JSDOM caso não esteja nativo
if (!globalThis.crypto) {
  // @ts-ignore
  globalThis.crypto = {};
}

if (!globalThis.crypto.subtle) {
  // @ts-ignore
  globalThis.crypto.subtle = {
    digest: async (algorithm: string, data: Uint8Array) => {
      // Retorna array fictício de 32 bytes para simulação de hash SHA-256 em JSDOM
      const buffer = new ArrayBuffer(32);
      const view = new Uint8Array(buffer);
      for (let i = 0; i < data.length && i < 32; i++) {
        view[i] = data[i];
      }
      return buffer;
    },
  };
}
