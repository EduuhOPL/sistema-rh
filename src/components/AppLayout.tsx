import React, { useState, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { NotificationBell } from './layout/NotificationBell';
import { CommandPaletteModal } from './layout/CommandPaletteModal';
import { AccessibilityControlBar } from './accessibility/AccessibilityControlBar';
import { UserOnboardingTour } from './onboarding/UserOnboardingTour';
import { HelpCenterModal } from './help/HelpCenterModal';
import { Badge } from './ui/Badge';
import { ToastProvider } from './ui/ToastProvider';
import { m } from 'motion/react';
import {
  LayoutDashboard,
  Clock,
  Wallet,
  Users,
  HeartHandshake,
  ShieldCheck,
  Search,
  LogOut,
  HelpCircle,
  X,
  Menu,
  ChevronRight,
} from 'lucide-react';

export type DomainId =
  | 'estrategia'
  | 'ponto'
  | 'dp'
  | 'carreira'
  | 'gente'
  | 'governanca';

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
  | 'documentos'
  | 'treinamentos'
  | 'relatorios'
  | 'auditoria'
  | 'integracoes'
  | 'configuracoes'
  | 'acessibilidade';

export interface NavSubItem {
  id: ActiveTab;
  label: string;
  requiredRole?: 'GESTOR' | 'RH_ADMIN';
  badge?: number;
}

export interface DomainConfig {
  id: DomainId;
  title: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ElementType;
  items: NavSubItem[];
}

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
  documentos: 'gente',
  treinamentos: 'gente',

  // Governança
  relatorios: 'governanca',
  auditoria: 'governanca',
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
      { id: 'aprovacoes', label: 'Central de Aprovações', requiredRole: 'GESTOR', badge: 3 },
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
      { id: 'validacao-rh', label: 'Mesa de Validação RH', requiredRole: 'RH_ADMIN', badge: 5 },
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
      { id: 'relatorios', label: 'Relatório Fiscal AEJ', requiredRole: 'RH_ADMIN' },
      { id: 'auditoria', label: 'Trilha de Auditoria & LGPD', requiredRole: 'RH_ADMIN' },
      { id: 'integracoes', label: 'Integrações & Ecossistema', requiredRole: 'RH_ADMIN' },
      { id: 'configuracoes', label: 'Configurações da Empresa', requiredRole: 'RH_ADMIN' },
      { id: 'acessibilidade', label: 'Acessibilidade & Inclusão' },
    ],
  },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

const ROLE_BADGES: Record<UserRole, { label: string; variant: 'info' | 'warning' | 'success' }> = {
  COLABORADOR: { label: 'Colaborador', variant: 'info' },
  GESTOR: { label: 'Gestor de Equipe', variant: 'warning' },
  RH_ADMIN: { label: 'Admin RH', variant: 'success' },
};

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { profile, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = (location.pathname.replace(/^\//, '') || 'dashboard') as ActiveTab;
  const onTabChange = (tab: ActiveTab) => navigate(`/${tab}`);
  const {
    isCommandPaletteOpen,
    toggleCommandPalette,
    isHelpCenterOpen,
    toggleHelpCenter,
  } = useUIStore();

  const [selectedDomainId, setSelectedDomainId] = useState<DomainId>(() => TAB_DOMAIN[activeTab] || 'estrategia');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  // Sincroniza o domínio ativo sempre que o activeTab mudar externamente
  useEffect(() => {
    const domainOfTab = TAB_DOMAIN[activeTab];
    if (domainOfTab && domainOfTab !== selectedDomainId) {
      setSelectedDomainId(domainOfTab);
    }
  }, [activeTab]);

  const userRole = profile?.role || 'COLABORADOR';

  const isItemAllowed = (item: NavSubItem): boolean => {
    if (!item.requiredRole) return true;
    if (item.requiredRole === 'GESTOR') return userRole === 'GESTOR' || userRole === 'RH_ADMIN';
    if (item.requiredRole === 'RH_ADMIN') return userRole === 'RH_ADMIN';
    return true;
  };

  // Domínios visíveis para o papel atual
  const visibleDomains = useMemo(() => {
    return DOMAINS.map((domain) => ({
      ...domain,
      allowedItems: domain.items.filter(isItemAllowed),
    })).filter((domain) => domain.allowedItems.length > 0);
  }, [userRole]);

  const currentDomain = useMemo(() => {
    const found = visibleDomains.find((d) => d.id === selectedDomainId);
    if (found) return found;
    if (visibleDomains[0]) return visibleDomains[0];
    return { ...DOMAINS[0], allowedItems: DOMAINS[0].items.filter(isItemAllowed) };
  }, [visibleDomains, selectedDomainId]);

  const currentTabItem = useMemo(() => {
    for (const d of DOMAINS) {
      const match = d.items.find((i) => i.id === activeTab);
      if (match) return match;
    }
    return null;
  }, [activeTab]);

  const handleDomainClick = (domain: (typeof visibleDomains)[0]) => {
    setSelectedDomainId(domain.id);
    const hasCurrentTab = domain.allowedItems.some((i) => i.id === activeTab);
    if (!hasCurrentTab && domain.allowedItems.length > 0) {
      onTabChange(domain.allowedItems[0].id);
    }
    setMobileDrawerOpen(true);
  };

  const handleSubItemClick = (tabId: ActiveTab) => {
    onTabChange(tabId);
    setMobileDrawerOpen(false);
  };

  const badgeInfo = profile ? ROLE_BADGES[profile.role] : ROLE_BADGES.COLABORADOR;

  return (
    <div className="flex h-screen w-full bg-app-bg text-ink overflow-hidden font-sans antialiased">
      {/* BARRA SUPERIOR DE ACESSIBILIDADE WCAG 2.1 */}
      <AccessibilityControlBar />

      {/* ========================================================================= */}
      {/* 1. RAIL DE NAVEGAÇÃO FIXO (104px, bg-nav-bg) */}
      {/* ========================================================================= */}
      <aside
        aria-label="Barra Principal de Domínios"
        className="hidden md:flex w-[104px] bg-nav-bg text-nav-text flex-col items-center py-4 flex-shrink-0 border-r border-nav-line select-none z-30"
      >
        {/* LOGO CORPORATIVO GRID RH */}
        <div className="flex flex-col items-center mb-5 px-2">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white font-extrabold text-base shadow-sm tracking-tight mb-1.5">
            GR
          </div>
          <span className="text-[11px] font-bold text-white tracking-tight leading-none">
            Grid<span className="text-accent-hover">RH</span>
          </span>
          <span className="text-[8px] text-nav-group tracking-wider font-semibold uppercase mt-0.5">
            Sinal
          </span>
        </div>

        {/* 6 DOMÍNIOS NO RAIL COM INDICADOR DESLIZANTE (layoutId) */}
        <nav aria-label="Domínios" className="flex-1 w-full flex flex-col items-center gap-1 px-1.5">
          {visibleDomains.map((dom) => {
            const Icon = dom.icon;
            const isActive = currentDomain.id === dom.id;
            return (
              <button
                key={dom.id}
                onClick={() => handleDomainClick(dom)}
                aria-current={isActive ? 'true' : undefined}
                className={`relative w-[92px] py-2.5 px-1 rounded-sm flex flex-col items-center justify-center gap-1 transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive
                    ? 'text-nav-active-text font-semibold'
                    : 'text-nav-text hover:text-white'
                }`}
              >
                {isActive && (
                  <m.div
                    layoutId="active-rail-indicator"
                    className="absolute inset-0 bg-nav-active rounded-sm shadow-sm"
                    transition={{ type: 'spring', stiffness: 500, damping: 35, duration: 0.25 }}
                  />
                )}
                <Icon className="relative z-10 w-[18px] h-[18px] flex-shrink-0 transition-transform group-hover:scale-105" />
                <span className="relative z-10 text-[9.5px] tracking-tight text-center leading-tight">
                  {dom.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>

        {/* ATALHO DE AJUDA NO RODAPÉ DO RAIL */}
        <div className="w-full px-2 pt-3 border-t border-nav-line flex flex-col items-center gap-1 text-nav-group">
          <button
            onClick={() => toggleHelpCenter(true)}
            title="Central de Ajuda & Guia"
            className="w-[92px] py-2 px-2 rounded-sm text-[10.5px] flex items-center justify-center gap-1.5 text-nav-text hover:bg-nav-active/60 hover:text-white transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Ajuda</span>
          </button>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. SUBMENU CONTEXTUAL FIXO (206px, bg-app-surface) */}
      {/* ========================================================================= */}
      <aside
        aria-label={`Seções de ${currentDomain.title}`}
        className="hidden md:flex w-[206px] bg-app-surface border-r border-line flex-col flex-shrink-0 select-none z-20"
      >
        {/* CABEÇALHO DO SUBMENU */}
        <div className="p-3.5 border-b border-line bg-app-raised flex-shrink-0">
          <h2 className="text-sm font-bold text-ink leading-snug font-sans">
            {currentDomain.title}
          </h2>
          <p className="text-[10.5px] text-ink-faint mt-0.5 leading-tight line-clamp-2 font-sans">
            {currentDomain.subtitle}
          </p>
        </div>

        {/* ITENS DO SUBMENU COM INDICADOR DESLIZANTE (layoutId) */}
        <nav
          aria-label={`Seções de ${currentDomain.title}`}
          className="flex-1 p-2 space-y-0.5 overflow-y-auto"
        >
          {currentDomain.allowedItems.map((item) => {
            const isItemActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSubItemClick(item.id)}
                aria-current={isItemActive ? 'page' : undefined}
                className={`relative w-full min-h-[38px] px-2.5 py-1.5 rounded-sm flex items-center justify-between gap-1.5 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isItemActive
                    ? 'text-accent font-semibold'
                    : 'text-ink-muted hover:bg-app-raised hover:text-ink'
                }`}
              >
                {isItemActive && (
                  <m.div
                    layoutId="active-submenu-indicator"
                    className="absolute inset-0 bg-accent-soft rounded-sm"
                    transition={{ type: 'spring', stiffness: 500, damping: 35, duration: 0.25 }}
                  />
                )}
                <span className="relative z-10 truncate font-sans">{item.label}</span>
                {item.badge !== undefined && (
                  <span className="relative z-10 bg-warn-soft text-warn rounded-full px-1.5 py-0.5 text-[10px] font-bold flex-shrink-0 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* RODAPÉ DO SUBMENU */}
        <div className="p-2.5 border-t border-line bg-app-raised text-[10px] text-ink-faint text-center font-sans flex-shrink-0">
          Grid RH &bull; Sinal
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 3. ÁREA PRINCIPAL & TOPBAR */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOPBAR ENXUTO (48px) */}
        <header className="h-12 bg-app-surface border-b border-line px-4 sm:px-6 flex items-center justify-between flex-shrink-0 z-10">
          {/* ESQUERDA: BREADCRUMB CANÔNICO & BOTÃO MOBILE */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="md:hidden p-1 text-ink-muted hover:text-ink rounded focus:outline-none"
              aria-label="Abrir Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-muted font-sans">
              <span className="hidden sm:inline font-medium text-ink-faint">{currentDomain.title}</span>
              <ChevronRight className="hidden sm:inline w-3 h-3 text-ink-faint flex-shrink-0" />
              <span className="font-bold text-ink truncate max-w-[200px] sm:max-w-none">
                {currentTabItem?.label || activeTab}
              </span>
            </nav>
          </div>

          {/* DIREITA: BUSCA ⌘K, NOTIFICAÇÃO, PERFIL E SAIR */}
          <div className="flex items-center gap-3">
            {/* BUSCA CANÔNICA NO SISTEMA (ÚNICA ENTRADA ⌘K) */}
            <button
              type="button"
              onClick={() => toggleCommandPalette(true)}
              className="flex items-center gap-2 bg-app-raised border border-line hover:border-line-strong px-2.5 py-1 rounded text-xs text-ink-muted hover:text-ink transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Buscar no sistema (⌘K)"
            >
              <Search className="w-3.5 h-3.5 text-ink-faint" />
              <span className="hidden sm:inline font-sans">Buscar…</span>
              <kbd className="hidden sm:inline font-mono text-[10px] bg-app-surface px-1 py-0.5 rounded border border-line text-ink-faint">
                ⌘K
              </kbd>
            </button>

            {/* SINO DE NOTIFICAÇÕES */}
            <NotificationBell />

            {/* PERFIL DO USUÁRIO & PAPEL */}
            {profile && (
              <div className="flex items-center gap-2.5 pl-2 border-l border-line">
                <div className="w-7 h-7 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-xs flex-shrink-0">
                  {profile.fullName?.charAt(0) || 'U'}
                </div>
                <div className="hidden lg:flex flex-col">
                  <span className="text-xs font-semibold text-ink leading-tight truncate max-w-[130px]">
                    {profile.fullName}
                  </span>
                  <div className="mt-0.5">
                    <Badge variant={badgeInfo.variant} size="sm">
                      {badgeInfo.label}
                    </Badge>
                  </div>
                </div>
              </div>
            )}

            {/* BOTÃO DE LOGOUT */}
            <button
              onClick={() => signOut()}
              title="Sair do Sistema"
              className="p-1.5 text-ink-faint hover:text-crit rounded hover:bg-app-raised transition-colors ml-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* CONTEÚDO PRINCIPAL RENDERIZADO */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-app-bg">
          {children}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* 4. MOBILE: BOTTOM BAR & DRAWER CONTEXTUAL (< md) */}
      {/* ========================================================================= */}
      <nav
        aria-label="Navegação Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-nav-bg border-t border-nav-line flex items-center justify-around px-1 z-40"
      >
        {visibleDomains.map((dom) => {
          const Icon = dom.icon;
          const isActive = currentDomain.id === dom.id;
          return (
            <button
              key={dom.id}
              onClick={() => handleDomainClick(dom)}
              className={`flex-1 py-1 flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                isActive ? 'text-nav-active-text font-semibold' : 'text-nav-text'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[9px] mt-0.5 leading-none">{dom.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* MOBILE BOTTOM SHEET SUBMENU */}
      {mobileDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-ink/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full bg-app-surface rounded-t-2xl max-h-[75vh] flex flex-col shadow-2xl border-t border-line"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-line flex items-center justify-between bg-app-raised">
              <div>
                <h3 className="text-sm font-bold text-ink">{currentDomain.title}</h3>
                <p className="text-[11px] text-ink-muted">{currentDomain.subtitle}</p>
              </div>
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 text-ink-muted hover:text-ink rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav
              aria-label={`Seções de ${currentDomain.title}`}
              className="p-3 space-y-1 overflow-y-auto"
            >
              {currentDomain.allowedItems.map((item) => {
                const isItemActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSubItemClick(item.id)}
                    aria-current={isItemActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-sm flex items-center justify-between text-left text-sm transition-colors ${
                      isItemActive
                        ? 'bg-accent-soft text-accent font-semibold'
                        : 'text-ink-muted hover:bg-app-raised hover:text-ink'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="bg-warn-soft text-warn rounded-full px-2 py-0.5 text-xs font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* MODAIS GLOBAIS & TOASTS */}
      <CommandPaletteModal isOpen={isCommandPaletteOpen} onClose={() => toggleCommandPalette(false)} />
      <UserOnboardingTour />
      <HelpCenterModal isOpen={isHelpCenterOpen} onClose={() => toggleHelpCenter(false)} />
      <ToastProvider />
    </div>
  );
};

export default AppLayout;
