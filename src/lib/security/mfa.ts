export type MfaGateState = 'OK' | 'ENROLL' | 'CHALLENGE';

// Papeis que exigem segundo fator (o dono da plataforma tambem e RH_ADMIN).
const MFA_REQUIRED_ROLES = ['RH_ADMIN'];

/**
 * Decide o que o usuario ve antes de entrar no app:
 * - OK: nao exige MFA, ou a sessao ja esta em aal2
 * - CHALLENGE: tem fator cadastrado, precisa digitar o codigo
 * - ENROLL: exige MFA mas nunca cadastrou um autenticador
 */
export function mfaGateState(input: {
  role: string;
  currentLevel: string | null;
  verifiedFactorCount: number;
}): MfaGateState {
  if (!MFA_REQUIRED_ROLES.includes(input.role)) return 'OK';
  if (input.currentLevel === 'aal2') return 'OK';
  return input.verifiedFactorCount > 0 ? 'CHALLENGE' : 'ENROLL';
}
