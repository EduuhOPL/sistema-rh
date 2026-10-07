import React from 'react';

export type DomainId = 'estrategia' | 'ponto' | 'dp' | 'carreira' | 'gente' | 'governanca';

export type ActiveTab =
  | 'dashboard'
  | 'analytics'
  | 'benchmarking'
  | 'ponto'
  | 'espelho'
  | 'aprovacoes'
  | 'folha-pagamento'
  | 'beneficios'
  | 'ferias'
  | 'recrutamento'
  | 'portal-candidato'
  | 'onboarding'
  | 'validacao-rh'
  | 'carreira-sucessao'
  | 'desempenho-pdi'
  | 'clima-enps'
  | 'diversidade-inclusao'
  | 'organograma'
  | 'colaboradores'
  | 'documentos'
  | 'treinamentos'
  | 'relatorios'
  | 'auditoria'
  | 'privacidade'
  | 'assinatura'
  | 'assinaturas'
  | 'empresas'
  | 'contatos'
  | 'suporte'
  | 'chamados'
  | 'integracoes'
  | 'configuracoes'
  | 'acessibilidade';

export interface NavSubItem {
  id: ActiveTab;
  label: string;
  requiredRole?: 'GESTOR' | 'RH_ADMIN';
  /** Visivel apenas ao dono da plataforma. */
  platformOwnerOnly?: boolean;
  badge?: number;
  /** Titulo do grupo no submenu; aparece quando muda em relacao ao item anterior. */
  group?: string;
}

export interface DomainConfig {
  id: DomainId;
  title: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ElementType;
  items: NavSubItem[];
}

export interface VisibleDomain extends DomainConfig {
  allowedItems: NavSubItem[];
}
