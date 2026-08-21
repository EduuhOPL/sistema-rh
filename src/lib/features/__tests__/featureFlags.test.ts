import { describe, it, expect, beforeEach } from 'vitest';
import { FeatureFlagService } from '../featureFlags';

describe('Sistema de Feature Flags (FeatureFlagService)', () => {
  beforeEach(() => {
    FeatureFlagService.clearOverrides();
  });

  it('deve avaliar flags habilitadas globalmente', () => {
    expect(FeatureFlagService.isEnabled('ENABLE_SCORM_EXTENSIONS')).toBe(true);
  });

  it('deve respeitar restrições de papel (RBAC)', () => {
    // RH_ADMIN tem permissão para eSocial
    expect(
      FeatureFlagService.isEnabled('ENABLE_ESOCIAL_AUTOSEND', {
        userId: 'u1',
        role: 'RH_ADMIN',
      })
    ).toBe(true);

    // COLABORADOR não tem permissão
    expect(
      FeatureFlagService.isEnabled('ENABLE_ESOCIAL_AUTOSEND', {
        userId: 'u2',
        role: 'COLABORADOR',
      })
    ).toBe(false);
  });

  it('deve respeitar restrições por Tenant/Empresa', () => {
    FeatureFlagService.updateFlag('ENABLE_AI_PREDICTIVE_TURNOVER', {
      name: 'ENABLE_AI_PREDICTIVE_TURNOVER',
      description: '',
      enabledGlobally: true,
      enabledTenants: ['tenant_sp_matriz'],
    });

    expect(
      FeatureFlagService.isEnabled('ENABLE_AI_PREDICTIVE_TURNOVER', {
        userId: 'u1',
        tenantId: 'tenant_sp_matriz',
        role: 'GESTOR',
      })
    ).toBe(true);

    expect(
      FeatureFlagService.isEnabled('ENABLE_AI_PREDICTIVE_TURNOVER', {
        userId: 'u2',
        tenantId: 'tenant_rj_filial',
        role: 'GESTOR',
      })
    ).toBe(false);
  });

  it('deve permitir overrides locais para testes de QA e Canary', () => {
    FeatureFlagService.setOverride('ENABLE_ESOCIAL_AUTOSEND', false);
    expect(FeatureFlagService.isEnabled('ENABLE_ESOCIAL_AUTOSEND', { userId: 'u1', role: 'RH_ADMIN' })).toBe(false);

    FeatureFlagService.setOverride('ENABLE_ESOCIAL_AUTOSEND', true);
    expect(FeatureFlagService.isEnabled('ENABLE_ESOCIAL_AUTOSEND', { userId: 'u2', role: 'COLABORADOR' })).toBe(true);
  });
});
