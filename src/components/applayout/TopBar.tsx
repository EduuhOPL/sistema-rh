import React from 'react';
import { Search, LogOut, Menu, ChevronRight, Building2 } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { NotificationBell } from '../layout/NotificationBell';
import { UserProfile } from '../../context/AuthContext';
import { CompanySwitcher } from './CompanySwitcher';

interface TopBarProps {
  domainTitle: string;
  tabLabel: string;
  profile: UserProfile | null;
  badgeInfo: { label: string; variant: 'info' | 'warning' | 'success' };
  onOpenMobileDrawer: () => void;
  onOpenCommandPalette: () => void;
  onSignOut: () => void;
  onProvisionCompany?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  domainTitle,
  tabLabel,
  profile,
  badgeInfo,
  onOpenMobileDrawer,
  onOpenCommandPalette,
  onSignOut,
  onProvisionCompany,
}) => (
  <header className="h-12 bg-app-surface border-b border-line px-4 sm:px-6 flex items-center justify-between flex-shrink-0 z-10">
    <div className="flex items-center gap-3">
      <button
        onClick={onOpenMobileDrawer}
        className="md:hidden p-1 text-ink-muted hover:text-ink rounded focus:outline-none"
        aria-label="Abrir Menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-muted font-sans">
        <span className="hidden sm:inline font-medium text-ink-faint">{domainTitle}</span>
        <ChevronRight className="hidden sm:inline w-3 h-3 text-ink-faint flex-shrink-0" />
        <span className="font-bold text-ink truncate max-w-[200px] sm:max-w-none">{tabLabel}</span>
      </nav>
    </div>

    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onOpenCommandPalette}
        className="flex items-center gap-2 bg-app-raised border border-line hover:border-line-strong px-2.5 py-1 rounded text-xs text-ink-muted hover:text-ink transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        title="Buscar no sistema (⌘K)"
      >
        <Search className="w-3.5 h-3.5 text-ink-faint" />
        <span className="hidden sm:inline font-sans">Buscar…</span>
        <kbd className="hidden sm:inline font-mono text-[10px] bg-app-surface px-1 py-0.5 rounded border border-line text-ink-faint">⌘K</kbd>
      </button>

      <CompanySwitcher />

      {profile?.isPlatformOwner && onProvisionCompany && (
        <button
          type="button"
          onClick={onProvisionCompany}
          title="Provisionar Empresa Cliente"
          className="flex items-center gap-1.5 bg-accent-soft border border-accent/20 hover:bg-accent hover:text-white px-2.5 py-1 rounded text-xs font-semibold text-accent transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Building2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Provisionar Empresa</span>
        </button>
      )}

      <NotificationBell />

      {profile && (
        <div className="flex items-center gap-2.5 pl-2 border-l border-line">
          <div className="w-7 h-7 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-xs flex-shrink-0">
            {profile.fullName?.charAt(0) || 'U'}
          </div>
          <div className="hidden lg:flex flex-col">
            <span className="text-xs font-semibold text-ink leading-tight truncate max-w-[130px]">{profile.fullName}</span>
            <div className="mt-0.5">
              <Badge variant={badgeInfo.variant} size="sm">
                {badgeInfo.label}
              </Badge>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={onSignOut}
        title="Sair do Sistema"
        className="p-1.5 text-ink-faint hover:text-crit rounded hover:bg-app-raised transition-colors ml-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  </header>
);
