import { LayoutDashboard, Clock, Wallet, Users, HeartHandshake, ShieldCheck } from 'lucide-react';
import { UserRole } from '../../context/AuthContext';
import { ActiveTab, DomainId, DomainConfig } from './types';

export const TAB_DOMAIN: Record<ActiveTab, DomainId> = {
  // Estratégia
  dashboard: 'estrategia',
  analytics: 'estrategia',
  benchmarking: 'estrategia',

  // Ponto
  ponto: 'ponto',
  espelho: 'ponto',
  aprovacoes: 'ponto',

  // DP
  'folha-pagamento': 'dp',
  beneficios: 'dp',
  ferias: 'dp',

  // Carreira
  recrutamento: 'carreira',
  'portal-candidato': 'carreira',
  onboarding: 'carreira',
  'validacao-rh': 'carreira',
  'carreira-sucessao': 'carreira',

  // Gente
  'desempenho-pdi': 'gente',
  'clima-enps': 'gente',
  'diversidade-inclusao': 'gente',
  organograma: 'gente',
  colaboradores: 'gente',
  documentos: 'gente',
  treinamentos: 'gente',

  // Governança
  relatorios: 'governanca',
  auditoria: 'governanca',
  privacidade: 'governanca',
  assinatura: 'governanca',
  assinaturas: 'governanca',
  empresas: 'governanca',
  contatos: 'governanca',
  suporte: 'governanca',
  chamados: 'governanca',
  integracoes: 'governanca',
  configuracoes: 'governanca',
  acessibilidade: 'governanca',
};

export const DOMAINS: DomainConfig[] = [
  {
    id: 'estrategia',
    title: 'Estratégia & Analytics',
    shortLabel: 'Estratégia',
    subtitle: 'Visão executiva, BI e People Analytics',
    icon: LayoutDashboard,
    items: [
      { id: 'dashboard', label: 'Visão Geral Executiva' },
      { id: 'analytics', label: 'People Analytics', requiredRole: 'GESTOR' },
      { id: 'benchmarking', label: 'Benchmarking & BI', requiredRole: 'RH_ADMIN' },
    ],
  },
  {
    id: 'ponto',
    title: 'Ponto & Frequência',
    shortLabel: 'Ponto',
    subtitle: 'Registro REP-P, espelho e aprovações',
    icon: Clock,
    items: [
      { id: 'ponto', label: 'Registrar Ponto REP-P' },
      { id: 'espelho', label: 'Espelho de Ponto' },
      { id: 'aprovacoes', label: 'Central de Aprovações', requiredRole: 'GESTOR' },
    ],
  },
  {
    id: 'dp',
    title: 'DP & Benefícios',
    shortLabel: 'DP',
    subtitle: 'Folha, benefícios e férias CLT',
    icon: Wallet,
    items: [
      { id: 'folha-pagamento', label: 'Folha & eSocial', requiredRole: 'RH_ADMIN' },
      { id: 'beneficios', label: 'Gestão de Benefícios' },
      { id: 'ferias', label: 'Férias & Ausências' },
    ],
  },
  {
    id: 'carreira',
    title: 'Atração & Carreira',
    shortLabel: 'Carreira',
    subtitle: 'ATS Kanban, OCR, validação e sucessão',
    icon: Users,
    items: [
      { id: 'recrutamento', label: 'Recrutamento ATS', requiredRole: 'RH_ADMIN' },
      { id: 'portal-candidato', label: 'Portal do Candidato' },
      { id: 'onboarding', label: 'Admissão Digital OCR', requiredRole: 'RH_ADMIN' },
      { id: 'validacao-rh', label: 'Mesa de Validação RH', requiredRole: 'RH_ADMIN' },
      { id: 'carreira-sucessao', label: 'Carreira & Sucessão', requiredRole: 'GESTOR' },
    ],
  },
  {
    id: 'gente',
    title: 'Gente & Desenvolvimento',
    shortLabel: 'Gente',
    subtitle: 'PDI 9-Box, clima, D&I, organograma e LMS',
    icon: HeartHandshake,
    items: [
      { id: 'desempenho-pdi', label: 'Avaliação & PDI' },
      { id: 'clima-enps', label: 'Clima & eNPS' },
      { id: 'diversidade-inclusao', label: 'Diversidade & Inclusão', requiredRole: 'RH_ADMIN' },
      { id: 'colaboradores', label: 'Colaboradores', requiredRole: 'GESTOR' },
      { id: 'organograma', label: 'Organograma' },
      { id: 'documentos', label: 'Prontuário Digital' },
      { id: 'treinamentos', label: 'Treinamentos LMS' },
    ],
  },
  {
    id: 'governanca',
    title: 'Governança & Integrações',
    shortLabel: 'Governança',
    subtitle: 'Relatório AEJ, auditoria, hub e configurações',
    icon: ShieldCheck,
    items: [
      { id: 'relatorios', label: 'Relatório Fiscal AEJ', requiredRole: 'RH_ADMIN', group: 'Segurança e privacidade' },
      { id: 'auditoria', label: 'Trilha de Auditoria & LGPD', requiredRole: 'RH_ADMIN', group: 'Segurança e privacidade' },
      { id: 'privacidade', label: 'Privacidade & Meus Dados', group: 'Segurança e privacidade' },
      { id: 'acessibilidade', label: 'Acessibilidade & Inclusão', group: 'Segurança e privacidade' },
      { id: 'configuracoes', label: 'Configurações da Empresa', requiredRole: 'RH_ADMIN', group: 'Empresa e suporte' },
      { id: 'integracoes', label: 'Integrações & Ecossistema', requiredRole: 'RH_ADMIN', group: 'Empresa e suporte' },
      { id: 'assinatura', label: 'Minha assinatura', requiredRole: 'RH_ADMIN', group: 'Empresa e suporte' },
      { id: 'suporte', label: 'Suporte', requiredRole: 'GESTOR', group: 'Empresa e suporte' },
      { id: 'empresas', label: 'Empresas', platformOwnerOnly: true, group: 'Plataforma' },
      { id: 'contatos', label: 'Contatos', platformOwnerOnly: true, group: 'Plataforma' },
      { id: 'chamados', label: 'Chamados e avisos', platformOwnerOnly: true, group: 'Plataforma' },
      { id: 'assinaturas', label: 'Assinaturas & Planos', platformOwnerOnly: true, group: 'Plataforma' },
    ],
  },
];

export const ROLE_BADGES: Record<UserRole, { label: string; variant: 'info' | 'warning' | 'success' }> = {
  COLABORADOR: { label: 'Colaborador', variant: 'info' },
  GESTOR: { label: 'Gestor de Equipe', variant: 'warning' },
  RH_ADMIN: { label: 'Admin RH', variant: 'success' },
};
