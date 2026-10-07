import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { TimeLog } from '../../types/rh';

export interface EncryptedPin {
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
}

interface OfflinePunchRecord {
  id: string;
  punchData: TimeLog;
  hashSignature: string;
  /** PIN cifrado (AES-GCM). Registros antigos, de antes desta versao, podem ter `pin` em texto claro ate serem enviados. */
  pinEnc?: EncryptedPin;
  pin?: string;
  createdAt: string;
  retryCount: number;
}

interface PontoDBSchema extends DBSchema {
  offline_punches: {
    key: string;
    value: OfflinePunchRecord;
    indexes: { 'by-created': string };
  };
  /** Chave de cifra do PIN. Guardada como CryptoKey nao exportavel: o JavaScript nao consegue ler o material da chave. */
  keys: {
    key: string;
    value: CryptoKey;
  };
}

const DB_NAME = 'rh_ponto_indexeddb';
const DB_VERSION = 2;
const PIN_KEY_ID = 'pin-aes-gcm';

let dbPromise: Promise<IDBPDatabase<PontoDBSchema>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<PontoDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('offline_punches')) {
          const punchStore = db.createObjectStore('offline_punches', { keyPath: 'id' });
          punchStore.createIndex('by-created', 'createdAt');
        }
        if (!db.objectStoreNames.contains('keys')) {
          db.createObjectStore('keys');
        }
      },
    });
  }
  return dbPromise;
}

// ---------------------------------------------------------------- cifra do PIN
// Protege o PIN guardado enquanto a batida espera conexao (nao fica legivel em texto claro no disco nem
// em copias do armazenamento do navegador). Nao protege contra codigo malicioso rodando na propria pagina.

export async function encryptPinWithKey(key: CryptoKey, pin: string): Promise<EncryptedPin> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(pin));
  return { iv, data };
}

export async function decryptPinWithKey(key: CryptoKey, enc: EncryptedPin): Promise<string> {
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: enc.iv }, key, enc.data);
  return new TextDecoder().decode(plain);
}

async function getPinKey(): Promise<CryptoKey> {
  if (!globalThis.crypto?.subtle) throw new Error('Armazenamento seguro indisponível neste navegador.');
  const db = await getDB();
  const existing = await db.get('keys', PIN_KEY_ID);
  if (existing) return existing;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await db.put('keys', key, PIN_KEY_ID);
  return key;
}

/** PIN em texto claro de um item da fila (decifra; aceita registros antigos). */
export async function readOfflinePin(item: OfflinePunchRecord): Promise<string> {
  if (item.pinEnc) return decryptPinWithKey(await getPinKey(), item.pinEnc);
  if (item.pin) return item.pin;
  throw new Error('Registro offline sem PIN.');
}

/**
 * Salva uma marcação de ponto na fila offline do IndexedDB
 */
export async function saveOfflinePunch(punch: TimeLog, hashSignature: string, pin: string): Promise<void> {
  const pinEnc = await encryptPinWithKey(await getPinKey(), pin);
  const db = await getDB();
  await db.put('offline_punches', {
    id: punch.id,
    punchData: punch,
    hashSignature,
    pinEnc,
    createdAt: new Date().toISOString(),
    retryCount: 0,
  });
}

/**
 * Obtém todas as marcações pendentes de sincronização
 */
export async function getPendingOfflinePunches() {
  const db = await getDB();
  return db.getAllFromIndex('offline_punches', 'by-created');
}

/**
 * Remove uma marcação da fila após sincronização com sucesso no servidor
 */
export async function removeOfflinePunch(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('offline_punches', id);
}

/**
 * Obtém a contagem de pontos acumulados offline
 */
export async function getPendingOfflineCount(): Promise<number> {
  const db = await getDB();
  return db.count('offline_punches');
}
