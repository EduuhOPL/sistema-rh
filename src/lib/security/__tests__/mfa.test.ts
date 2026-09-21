import { describe, expect, it } from 'vitest';
import { mfaGateState } from '../mfa';

describe('mfaGateState', () => {
  it('nao exige MFA de colaborador nem de gestor', () => {
    expect(mfaGateState({ role: 'COLABORADOR', currentLevel: 'aal1', verifiedFactorCount: 0 })).toBe('OK');
    expect(mfaGateState({ role: 'GESTOR', currentLevel: 'aal1', verifiedFactorCount: 0 })).toBe('OK');
  });

  it('RH_ADMIN sem autenticador cadastrado precisa cadastrar', () => {
    expect(mfaGateState({ role: 'RH_ADMIN', currentLevel: 'aal1', verifiedFactorCount: 0 })).toBe('ENROLL');
  });

  it('RH_ADMIN com autenticador mas sessao aal1 precisa confirmar o codigo', () => {
    expect(mfaGateState({ role: 'RH_ADMIN', currentLevel: 'aal1', verifiedFactorCount: 1 })).toBe('CHALLENGE');
  });

  it('RH_ADMIN com sessao aal2 entra', () => {
    expect(mfaGateState({ role: 'RH_ADMIN', currentLevel: 'aal2', verifiedFactorCount: 1 })).toBe('OK');
  });

  it('nivel desconhecido nunca libera RH_ADMIN', () => {
    expect(mfaGateState({ role: 'RH_ADMIN', currentLevel: null, verifiedFactorCount: 1 })).toBe('CHALLENGE');
  });
});
