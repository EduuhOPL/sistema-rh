import { TimeLog } from '../../types/rh';

export interface SignedTimeLog extends TimeLog {
  hashSignature: string;
  signedAt: string;
  alg: string;
}

/**
 * Constrói o payload canônico da batida de ponto para encadeamento imutável (Portaria 671 MTP / REP-P)
 * Estrutura: ID | UserID | Tipo | Timestamp | Latitude | Longitude | DeviceInfo | PreviousHash
 */
export function buildCanonicalPunchPayload(log: TimeLog): string {
  return `${log.id}|${log.user_id}|${log.type}|${log.timestamp}|${log.latitude ?? 0}|${log.longitude ?? 0}|${log.device_info ?? 'DEV_DEFAULT'}|${log.previous_hash ?? 'GENESIS_BLOCK'}`;
}

/**
 * Função utilitária para gerar hash SHA-256 no browser ou Node (Web Crypto API)
 */
export async function generateSHA256Hash(message: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Função utilitária para gerar assinatura HMAC-SHA-256 autenticada com chave segura
 */
export async function generateHMACSHA256(message: string, secretKey: string): Promise<string> {
  const enc = new TextEncoder();
  const keyData = enc.encode(secretKey);
  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  const hashArray = Array.from(new Uint8Array(signatureBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Assina digitalmente o registro de ponto com encadeamento de blocos (Portaria 671 MTP / REP-P).
 * - Sem segredos hardcoded no frontend.
 * - Caso uma chave secreta seja informada (em ambiente de backend / worker seguro), utiliza HMAC-SHA256.
 * - Caso contrário, utiliza o hash determinístico canônico SHA-256 da cadeia de marcações.
 */
export async function signTimePunch(
  log: TimeLog,
  secretKey?: string
): Promise<SignedTimeLog> {
  const signedAt = new Date().toISOString();
  const rawPayload = buildCanonicalPunchPayload(log);
  
  const hashSignature = secretKey
    ? await generateHMACSHA256(rawPayload, secretKey)
    : await generateSHA256Hash(rawPayload);

  return {
    ...log,
    hashSignature,
    signature_hash: hashSignature,
    signedAt,
    alg: secretKey ? 'HMAC-SHA-256' : 'SHA-256',
  };
}

/**
 * Valida a integridade da assinatura digital de um registro de ponto.
 */
export async function verifyTimePunchSignature(
  signedLog: SignedTimeLog,
  secretKey?: string
): Promise<boolean> {
  const rawPayload = buildCanonicalPunchPayload(signedLog);
  const recomputedHash = secretKey
    ? await generateHMACSHA256(rawPayload, secretKey)
    : await generateSHA256Hash(rawPayload);

  return recomputedHash === (signedLog.hashSignature || signedLog.signature_hash);
}
