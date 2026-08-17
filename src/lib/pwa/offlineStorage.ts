import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { TimeLog } from '../../types/rh';

interface PontoDBSchema extends DBSchema {
  offline_punches: {
    key: string;
    value: {
      id: string;
      punchData: TimeLog;
      hashSignature: string;
      createdAt: string;
      retryCount: number;
    };
    indexes: { 'by-created': string };
  };
  company_policy: {
    key: string;
    value: {
      tenantId: string;
      requireFacialRecognition: 'OBRIGATORIO' | 'OPCIONAL' | 'DESATIVADO';
      maxGpsToleranceMeters: number;
      updatedAt: string;
    };
  };
}

const DB_NAME = 'rh_ponto_indexeddb';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<PontoDBSchema>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<PontoDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('offline_punches')) {
          const punchStore = db.createObjectStore('offline_punches', { keyPath: 'id' });
          punchStore.createIndex('by-created', 'createdAt');
        }
        if (!db.objectStoreNames.contains('company_policy')) {
          db.createObjectStore('company_policy', { keyPath: 'tenantId' });
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Salva uma marcação de ponto na fila offline do IndexedDB
 */
export async function saveOfflinePunch(punch: TimeLog, hashSignature: string): Promise<void> {
  const db = await getDB();
  await db.put('offline_punches', {
    id: punch.id,
    punchData: punch,
    hashSignature,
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

/**
 * Armazena a política de ponto da empresa no cache local
 */
export async function saveCompanyPolicy(policy: {
  tenantId: string;
  requireFacialRecognition: 'OBRIGATORIO' | 'OPCIONAL' | 'DESATIVADO';
  maxGpsToleranceMeters: number;
}) {
  const db = await getDB();
  await db.put('company_policy', {
    ...policy,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Obtém a política de ponto da empresa armazenada localmente
 */
export async function getCompanyPolicy(tenantId: string = 'default') {
  const db = await getDB();
  const policy = await db.get('company_policy', tenantId);
  return (
    policy || {
      tenantId,
      requireFacialRecognition: 'DESATIVADO' as const,
      maxGpsToleranceMeters: 500,
      updatedAt: new Date().toISOString(),
    }
  );
}
