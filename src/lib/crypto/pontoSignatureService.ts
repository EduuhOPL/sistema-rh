import { TimeLog } from '../../types/rh';

export interface SignedTimeLog extends TimeLog {
  hashSignature: string;
  signedAt: string;
  alg: string;
}

/**
 * Função utilitária para gerar hash SHA-256 no browser (Web Crypto API)
 */
export async function generateSHA256Hash(message: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Assina digitalmente o registro de ponto com encadeamento de blocos (Portaria 671 MTP / REP-P)
 * Payload: ID + UserID + Tipo + Timestamp + Lat + Long + DeviceFingerprint + PreviousHash + SecretSalt
 */
export async function signTimePunch(
  log: TimeLog,
  companySecretSalt: string = 'REP_P_SECRET_RH_KEY'
): Promise<SignedTimeLog> {
  const signedAt = new Date().toISOString();
  const rawPayload = `${log.id}|${log.user_id}|${log.type}|${log.timestamp}|${log.latitude ?? 0}|${log.longitude ?? 0}|${log.device_info ?? 'DEV_DEFAULT'}|${log.previous_hash ?? 'GENESIS_BLOCK'}|${companySecretSalt}`;
  const hashSignature = await generateSHA256Hash(rawPayload);

  return {
    ...log,
    hashSignature,
    signature_hash: hashSignature,
    signedAt,
    alg: 'SHA-256',
  };
}

/**
 * Valida a integridade da assinatura digital de um registro de ponto
 */
export async function verifyTimePunchSignature(
  signedLog: SignedTimeLog,
  companySecretSalt: string = 'REP_P_SECRET_RH_KEY'
): Promise<boolean> {
  const rawPayload = `${signedLog.id}|${signedLog.user_id}|${signedLog.type}|${signedLog.timestamp}|${signedLog.latitude ?? 0}|${signedLog.longitude ?? 0}|${signedLog.device_info ?? 'DEV_DEFAULT'}|${signedLog.previous_hash ?? 'GENESIS_BLOCK'}|${companySecretSalt}`;
  const recomputedHash = await generateSHA256Hash(rawPayload);
  return recomputedHash === signedLog.hashSignature;
}
