// ==============================================================================
// SISTEMA DE FEATURE FLAGS & LANÇAMENTOS PROGRESSIVOS (CANARY RELEASES)
// Suporte a flags globais, por tenant (empresa), por papel e percentual de usuários
// ==============================================================================

import { UserRole } from '../../context/AuthContext';

export type FeatureFlagName =
  | 'ENABLE_ESOCIAL_AUTOSEND'
  | 'ENABLE_FACIAL_LIVENESS_2FA'
  | 'ENABLE_AI_PREDICTIVE_TURNOVER'
  | 'ENABLE_SCORM_EXTENSIONS'
  | 'ENABLE_ADVANCED_DIVERSITY_EXPORT'
  | 'ENABLE_INSTANT_TIMESHEET_WEBSOCKET';

export interface FeatureFlagRule {
  name: FeatureFlagName;
  description: string;
  enabledGlobally: boolean;
  enabledTenants?: string[]; // IDs de empresas autorizadas
  allowedRoles?: UserRole[]; // Papéis com permissão
  rolloutPercentage?: number; // 0 a 100% dos usuários
}

export interface UserEvaluationContext {
  userId: string;
  tenantId?: string;
  role?: UserRole;
}

const DEFAULT_FLAGS: Record<FeatureFlagName, FeatureFlagRule> = {
  ENABLE_ESOCIAL_AUTOSEND: {
    name: 'ENABLE_ESOCIAL_AUTOSEND',
    description: 'Transmissão síncrona/imediata de eventos S-1200 e S-1210 ao eSocial',
    enabledGlobally: true,
    allowedRoles: ['RH_ADMIN'],
  },
  ENABLE_FACIAL_LIVENESS_2FA: {
    name: 'ENABLE_FACIAL_LIVENESS_2FA',
    description: 'Verificação de vivacidade facial no ponto com câmera',
    enabledGlobally: true,
    rolloutPercentage: 100,
  },
  ENABLE_AI_PREDICTIVE_TURNOVER: {
    name: 'ENABLE_AI_PREDICTIVE_TURNOVER',
    description: 'Módulo preditivo de risco de turnover por Machine Learning',
    enabledGlobally: true,
    allowedRoles: ['GESTOR', 'RH_ADMIN'],
  },
  ENABLE_SCORM_EXTENSIONS: {
    name: 'ENABLE_SCORM_EXTENSIONS',
    description: 'Suporte a pacotes interativos SCORM 1.2/2004 e eventos xAPI no LMS',
    enabledGlobally: true,
  },
  ENABLE_ADVANCED_DIVERSITY_EXPORT: {
    name: 'ENABLE_ADVANCED_DIVERSITY_EXPORT',
    description: 'Exportação de relatórios demográficos e paridade salarial D&I',
    enabledGlobally: true,
    allowedRoles: ['RH_ADMIN'],
  },
  ENABLE_INSTANT_TIMESHEET_WEBSOCKET: {
    name: 'ENABLE_INSTANT_TIMESHEET_WEBSOCKET',
    description: 'Notificações push reativas no espelho via Supabase Realtime',
    enabledGlobally: true,
  },
};

export class FeatureFlagService {
  private static flags: Map<FeatureFlagName, FeatureFlagRule> = new Map(
    Object.entries(DEFAULT_FLAGS) as [FeatureFlagName, FeatureFlagRule][]
  );
  private static localOverrides: Map<FeatureFlagName, boolean> = new Map();

  /**
   * Avalia deterministicamente se uma feature está habilitada para o usuário/contexto
   */
  public static isEnabled(
    flagName: FeatureFlagName,
    context?: UserEvaluationContext
  ): boolean {
    // 1. Verifica se há override manual em memória/testes
    if (this.localOverrides.has(flagName)) {
      return this.localOverrides.get(flagName)!;
    }

    const flag = this.flags.get(flagName);
    if (!flag) return false;

    // 2. Se desativada globalmente e sem exceções
    if (!flag.enabledGlobally) {
      return false;
    }

    // 3. Validação de Tenant (Empresa)
    if (flag.enabledTenants && flag.enabledTenants.length > 0) {
      if (!context?.tenantId || !flag.enabledTenants.includes(context.tenantId)) {
        return false;
      }
    }

    // 4. Validação por Papel (RBAC)
    if (flag.allowedRoles && flag.allowedRoles.length > 0) {
      if (!context?.role || !flag.allowedRoles.includes(context.role)) {
        return false;
      }
    }

    // 5. Validação de Rollout Percentual (Hash determinístico do userId)
    if (flag.rolloutPercentage !== undefined && flag.rolloutPercentage < 100) {
      if (!context?.userId) return false;
      const userHash = this.computeUserHash(context.userId);
      if (userHash >= flag.rolloutPercentage) {
        return false;
      }
    }

    return true;
  }

  /**
   * Define um override local de flag (útil para testes unitários e canary local)
   */
  public static setOverride(flagName: FeatureFlagName, enabled: boolean): void {
    this.localOverrides.set(flagName, enabled);
  }

  /**
   * Remove todos os overrides manuais
   */
  public static clearOverrides(): void {
    this.localOverrides.clear();
  }

  /**
   * Atualiza as regras de uma flag em runtime
   */
  public static updateFlag(flagName: FeatureFlagName, rule: Partial<FeatureFlagRule>): void {
    const existing = this.flags.get(flagName) || DEFAULT_FLAGS[flagName];
    this.flags.set(flagName, { ...existing, ...rule });
  }

  /**
   * Função hash simples e determinística para rollout de 0 a 99
   */
  private static computeUserHash(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = (hash << 5) - hash + userId.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash) % 100;
  }
}
