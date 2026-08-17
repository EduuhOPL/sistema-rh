import React, { useState } from 'react';
import { useAuth, UserRole } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { NotificationBell } from './layout/NotificationBell';
import { CommandPaletteModal } from './layout/CommandPaletteModal';
import {
  LayoutDashboard,
  BarChart3,
  Clock,
  FileText,
  FolderArchive,
  Target,
  Network,
  GraduationCap,
  UserPlus,
  CheckSquare,
  ShieldCheck,
  FileCheck,
  LogOut,
  Bell,
  Menu,
  X,
  Building2,
  Search,
  Sliders,
  Palmtree,
  Sparkles,
  UserCheck,
  ChevronRight
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'ponto'
  | 'espelho'
  | 'analytics'
  | 'documentos'
  | 'clima-enps'
  | 'desempenho-pdi'
  | 'organograma'
  | 'ferias'
  | 'treinamentos'
  | 'aprovacoes'
  | 'relatorios'
  | 'onboarding'
  | 'validacao-rh'
  | 'auditoria'
  | 'configuracoes';

interface AppLayoutProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  children: React.ReactNode;
}

const ROLE_BADGES: Record<UserRole, { label: string; color: string }> = {
  COLABORADOR: { label: 'Colaborador', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  GESTOR: { label: 'Gestor de Equipe', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  RH_ADMIN: { label: 'Administrador RH', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

const TAB_TITLES: Record<ActiveTab, { title: string; category: string }> = {
  dashboard: { title: 'Visão Geral Executiva', category: 'Gestão & Métricas' },
  analytics: { title: 'People Analytics', category: 'Gestão & Métricas' },
  ponto: { title: 'Registrar Ponto', category: 'Controle de Jornada' },
  espelho: { title: 'Espelho de Ponto', category: 'Controle de Jornada' },
  'clima-enps': { title: 'Clima & eNPS', category: 'Gestão de Pessoas' },
  documentos: { title: 'Prontuário Digital', category: 'Gestão de Pessoas' },
  'desempenho-pdi': { title: 'Avaliação & PDI', category: 'Gestão de Pessoas' },
  organograma: { title: 'Organograma', category: 'Gestão de Pessoas' },
  ferias: { title: 'Gestão de Férias & Ausências', category: 'Gestão de Pessoas' },
  treinamentos: { title: 'Treinamentos LMS', category: 'Desenvolvimento' },
  onboarding: { title: 'Admissão OCR', category: 'Admissão' },
  aprovacoes: { title: 'Central de Aprovações', category: 'Administrativo' },
  'validacao-rh': { title: 'Validação RH', category: 'Administrativo' },
  relatorios: { title: 'AEJ (Portaria 671)', category: 'Relatórios' },
  auditoria: { title: 'Trilha de Auditoria & LGPD', category: 'Segurança & LGPD' },
  configuracoes: { title: 'Configurações Corporativas', category: 'Administrativo' },
};

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  onTabChange,
  children,
}) => {
  const { profile, signOut } = useAuth();
  const { isCommandPaletteOpen, toggleCommandPalette } = useUIStore();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);

  if (!profile) return <>{children}</>;

  const badge = ROLE_BADGES[profile.role];
  const currentNav = TAB_TITLES[activeTab] || { title: 'Dashboard', category: 'Geral' };

  const canAccessGestor = profile.role === 'GESTOR' || profile.role === 'RH_ADMIN';
  const canAccessRH = profile.role === 'RH_ADMIN';

  const handleMobileTabClick = (tab: ActiveTab) => {
    onTabChange(tab);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#e4e5e6] font-sans antialiased text-slate-800 flex flex-col md:flex-row relative">
      
      {/* OVERLAY DARK MOBILE QUANDO A SIDEBAR OU DRAWER ESTÃO ABERTOS */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)} 
          className="fixed inset-0 bg-slate-950/50 z-40 md:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* ========================================================================= */}
      {/* SIDEBAR ESTRUTURAL FIXA EM SCROLL (`md:sticky md:top-0 md:h-screen`) */}
      {/* ========================================================================= */}
      <aside 
        className={`fixed md:sticky md:top-0 md:h-screen top-0 bottom-0 left-0 z-50 w-64 bg-[#1E1B4B] text-slate-300 flex flex-col transition-all duration-300 transform ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-64'
        } shadow-xl border-r border-indigo-950/80 flex-shrink-0`}
      >
        {/* LOGO CORPORATIVO */}
        <div className="h-16 flex items-center justify-between px-4 bg-[#18163f] border-b border-indigo-900/60 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white shadow-md font-extrabold text-sm">
              RH
            </div>
            <div>
              <span className="font-extrabold text-white text-base tracking-tight block leading-none">
                Enterprise<span className="text-[#2563EB]">RH</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider uppercase block mt-0.5">
                Ponto & People Ops
              </span>
            </div>
          </div>

          <button 
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* NAVEGAÇÃO INTERNA DA SIDEBAR */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-6 text-xs font-medium scrollbar-thin scrollbar-thumb-indigo-900">
          
          {/* GRUPO 1: GESTÃO & MÉTRICAS */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-mono font-bold text-indigo-300/70 uppercase tracking-wider">
              Gestão & Métricas
            </div>
            <div className="space-y-1">
              <button
                onClick={() => handleMobileTabClick('dashboard')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'dashboard'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <LayoutDashboard className="w-4 h-4 text-blue-400" />
                <span>Visão Geral Executiva</span>
              </button>

              {canAccessGestor && (
                <button
                  onClick={() => handleMobileTabClick('analytics')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                    activeTab === 'analytics'
                      ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                      : 'hover:bg-white/10 hover:text-white text-slate-300'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>People Analytics</span>
                </button>
              )}
            </div>
          </div>

          {/* GRUPO 2: CONTROLE DE JORNADA */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-mono font-bold text-indigo-300/70 uppercase tracking-wider">
              Controle de Jornada (Ponto 671)
            </div>
            <div className="space-y-1">
              <button
                onClick={() => handleMobileTabClick('ponto')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'ponto'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Registrar Ponto</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('espelho')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'espelho'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <FileText className="w-4 h-4 text-amber-400" />
                <span>Espelho de Ponto</span>
              </button>
            </div>
          </div>

          {/* GRUPO 3: GESTÃO DE PESSOAS */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-mono font-bold text-indigo-300/70 uppercase tracking-wider">
              Gestão de Pessoas
            </div>
            <div className="space-y-1">
              <button
                onClick={() => handleMobileTabClick('clima-enps')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'clima-enps'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <Sparkles className="w-4 h-4 text-yellow-400" />
                <span>Clima & eNPS</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('documentos')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'documentos'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <FolderArchive className="w-4 h-4 text-indigo-400" />
                <span>Prontuário Digital</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('desempenho-pdi')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'desempenho-pdi'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <Target className="w-4 h-4 text-rose-400" />
                <span>Avaliação & PDI</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('organograma')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'organograma'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <Network className="w-4 h-4 text-purple-400" />
                <span>Organograma</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('ferias')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'ferias'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <Palmtree className="w-4 h-4 text-amber-400" />
                <span>Gestão de Férias</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('treinamentos')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'treinamentos'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-teal-400" />
                <span>Treinamentos LMS</span>
              </button>

              <button
                onClick={() => handleMobileTabClick('onboarding')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                  activeTab === 'onboarding'
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                    : 'hover:bg-white/10 hover:text-white text-slate-300'
                }`}
              >
                <UserPlus className="w-4 h-4 text-cyan-400" />
                <span>Admissão OCR</span>
              </button>
            </div>
          </div>

          {/* GRUPO 4: ADMINISTRATIVO & AUDITORIA */}
          {(canAccessGestor || canAccessRH) && (
            <div>
              <div className="px-3 mb-2 text-[10px] font-mono font-bold text-indigo-300/70 uppercase tracking-wider">
                Administrativo & Compliance
              </div>
              <div className="space-y-1">
                {canAccessGestor && (
                  <button
                    onClick={() => handleMobileTabClick('aprovacoes')}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                      activeTab === 'aprovacoes'
                        ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                        : 'hover:bg-white/10 hover:text-white text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                      <span>Central Aprovações</span>
                    </span>
                    <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                      3
                    </span>
                  </button>
                )}

                {canAccessRH && (
                  <>
                    <button
                      onClick={() => handleMobileTabClick('validacao-rh')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                        activeTab === 'validacao-rh'
                          ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                          : 'hover:bg-white/10 hover:text-white text-slate-300'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      <span>Validação RH</span>
                    </button>

                    <button
                      onClick={() => handleMobileTabClick('relatorios')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                        activeTab === 'relatorios'
                          ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                          : 'hover:bg-white/10 hover:text-white text-slate-300'
                      }`}
                    >
                      <FileCheck className="w-4 h-4 text-emerald-400" />
                      <span>AEJ (Portaria 671)</span>
                    </button>

                    <button
                      onClick={() => handleMobileTabClick('auditoria')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                        activeTab === 'auditoria'
                          ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                          : 'hover:bg-white/10 hover:text-white text-slate-300'
                      }`}
                    >
                      <ShieldCheck className="w-4 h-4 text-rose-400" />
                      <span>Auditoria & LGPD</span>
                    </button>

                    <button
                      onClick={() => handleMobileTabClick('configuracoes')}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left font-semibold transition-all min-h-[44px] ${
                        activeTab === 'configuracoes'
                          ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/20'
                          : 'hover:bg-white/10 hover:text-white text-slate-300'
                      }`}
                    >
                      <Sliders className="w-4 h-4 text-amber-400" />
                      <span>Configurações</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </nav>

        {/* CRÉDITO RODAPÉ DA SIDEBAR */}
        <div className="p-3 bg-[#181d24] border-t border-[#14181f] text-[10px] text-slate-500 text-center font-mono flex-shrink-0">
          EnterpriseRH PWA &bull; v4.2
        </div>
      </aside>

      {/* ÁREA DIREITA PRINCIPAL */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* HEADER SUPERIOR CLARO */}
        <header className="bg-white border-b border-slate-200 h-14 flex items-center justify-between px-4 sm:px-6 shadow-xs sticky top-0 z-30">
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-slate-500 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-100 transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              title="Alternar Menu Lateral"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* BREADCRUMB */}
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="hover:text-slate-800 cursor-pointer hidden sm:inline">Home</span>
              <span className="hidden sm:inline">/</span>
              <span className="hover:text-slate-800 cursor-pointer hidden sm:inline">{currentNav.category}</span>
              <span className="hidden sm:inline">/</span>
              <span className="font-semibold text-slate-800">{currentNav.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => toggleCommandPalette(true)}
              className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded border border-slate-200 text-xs transition-colors"
              title="Buscar com Atalho (Cmd + K)"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Buscar...</span>
              <kbd className="bg-white border border-slate-300 text-[10px] font-bold text-slate-500 px-1 rounded shadow-2xs">
                ⌘K
              </kbd>
            </button>

            <NotificationBell onNavigateTab={onTabChange} />

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-3">
              <img
                src={profile.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150'}
                alt={profile.fullName}
                className="w-8 h-8 rounded-full object-cover border border-slate-300 shadow-xs"
              />

              <div className="hidden sm:block text-left text-xs">
                <div className="font-semibold text-slate-800 leading-tight">{profile.fullName}</div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${badge.color}`}>
                    {badge.label}
                  </span>
                </div>
              </div>

              <button
                onClick={signOut}
                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                title="Sair do Sistema"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>

          </div>
        </header>

        {/* CONTAINER DE CONTEÚDO PRINCIPAL (COM PADDING BOTTOM EM MOBILE PARA NÃO COBRIR A BOTTOM BAR) */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto pb-20 md:pb-6">
          {children}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* BARRA DE NAVEGAÇÃO INFERIOR FIXA PARA MOBILE (`md:hidden`) */}
      {/* ========================================================================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1E1B4B] border-t border-indigo-950/80 shadow-2xl flex items-center justify-around h-16 px-1">
        
        {/* 1. Início */}
        <button
          onClick={() => handleMobileTabClick('dashboard')}
          className={`flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-medium transition-colors ${
            activeTab === 'dashboard' ? 'text-[#2563EB] font-semibold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Início</span>
        </button>

        {/* 2. Registrar Ponto */}
        <button
          onClick={() => handleMobileTabClick('ponto')}
          className={`flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-medium transition-colors ${
            activeTab === 'ponto' ? 'text-[#10B981] font-semibold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="w-5 h-5" />
          <span>Ponto</span>
        </button>

        {/* 3. Espelho */}
        <button
          onClick={() => handleMobileTabClick('espelho')}
          className={`flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-medium transition-colors ${
            activeTab === 'espelho' ? 'text-amber-400 font-semibold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-5 h-5" />
          <span>Espelho</span>
        </button>

        {/* 4. Férias */}
        <button
          onClick={() => handleMobileTabClick('ferias')}
          className={`flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-medium transition-colors ${
            activeTab === 'ferias' ? 'text-indigo-400 font-semibold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Palmtree className="w-5 h-5" />
          <span>Férias</span>
        </button>

        {/* 5. Menu Drawer */}
        <button
          onClick={() => setMobileDrawerOpen(true)}
          className={`flex flex-col items-center justify-center gap-1 w-full h-full text-[10px] font-medium transition-colors ${
            mobileDrawerOpen ? 'text-purple-400 font-semibold' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>Menu</span>
        </button>

      </nav>

      {/* ========================================================================= */}
      {/* DRAWER MOBILE DESLIZANTE PARA MÓDULOS SECUNDÁRIOS */}
      {/* ========================================================================= */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex flex-col justify-end md:hidden">
          <div className="bg-[#1E1B4B] text-white border-t border-indigo-900 rounded-t-2xl max-h-[80vh] flex flex-col overflow-hidden animate-slideUp">
            
            {/* Cabeçalho do Drawer */}
            <div className="p-4 border-b border-indigo-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#2563EB]" />
                <span className="font-semibold text-sm">Todos os Módulos RH</span>
              </div>
              <button 
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Lista de Módulos */}
            <div className="p-4 overflow-y-auto space-y-2 text-xs font-medium">
              
              <button
                onClick={() => handleMobileTabClick('clima-enps')}
                className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  <span>Clima & eNPS</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                onClick={() => handleMobileTabClick('documentos')}
                className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
              >
                <span className="flex items-center gap-3">
                  <FolderArchive className="w-4 h-4 text-indigo-400" />
                  <span>Prontuário Digital</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                onClick={() => handleMobileTabClick('desempenho-pdi')}
                className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
              >
                <span className="flex items-center gap-3">
                  <Target className="w-4 h-4 text-rose-400" />
                  <span>Avaliação & PDI</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                onClick={() => handleMobileTabClick('organograma')}
                className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
              >
                <span className="flex items-center gap-3">
                  <Network className="w-4 h-4 text-purple-400" />
                  <span>Organograma</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                onClick={() => handleMobileTabClick('treinamentos')}
                className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
              >
                <span className="flex items-center gap-3">
                  <GraduationCap className="w-4 h-4 text-teal-400" />
                  <span>Treinamentos LMS</span>
                </span>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              {canAccessGestor && (
                <button
                  onClick={() => handleMobileTabClick('aprovacoes')}
                  className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
                >
                  <span className="flex items-center gap-3">
                    <CheckSquare className="w-4 h-4 text-amber-400" />
                    <span>Central de Aprovações</span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              )}

              {canAccessRH && (
                <>
                  <button
                    onClick={() => handleMobileTabClick('configuracoes')}
                    className="w-full p-3 bg-white/5 hover:bg-white/10 rounded-xl flex items-center justify-between text-left transition-colors min-h-[48px]"
                  >
                    <span className="flex items-center gap-3">
                      <Sliders className="w-4 h-4 text-amber-400" />
                      <span>Configurações Corporativas</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </>
              )}

              <div className="pt-2 border-t border-indigo-900">
                <button
                  onClick={signOut}
                  className="w-full p-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl flex items-center justify-center gap-2 transition-colors min-h-[48px] font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sair do Aplicativo</span>
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/* PALETTE DE COMANDOS GLOBAL (CMD + K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => toggleCommandPalette(false)}
        onSelectTab={(tabId) => onTabChange(tabId as ActiveTab)}
      />

    </div>
  );
};

export default AppLayout;
