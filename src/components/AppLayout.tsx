import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { CommandPaletteModal } from './layout/CommandPaletteModal';
import { AccessibilityControlBar } from './accessibility/AccessibilityControlBar';
import { UserOnboardingTour } from './onboarding/UserOnboardingTour';
import { HelpCenterModal } from './help/HelpCenterModal';
import { ToastProvider } from './ui/ToastProvider';
import { PageTransition } from './ui/motion/MotionWrapper';
import { ROLE_BADGES } from './applayout/domains';
import { useAppNavigation } from './applayout/useAppNavigation';
import { DesktopDomainRail } from './applayout/DesktopDomainRail';
import { DesktopSubmenu } from './applayout/DesktopSubmenu';
import { TopBar } from './applayout/TopBar';
import { BillingBanner } from './billing/BillingBanner';
import { MobileBottomNav } from './applayout/MobileBottomNav';
import { MobileDrawer } from './applayout/MobileDrawer';

export type { DomainId, ActiveTab, NavSubItem, DomainConfig } from './applayout/types';
export { TAB_DOMAIN, DOMAINS } from './applayout/domains';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const { isCommandPaletteOpen, toggleCommandPalette, isHelpCenterOpen, toggleHelpCenter } = useUIStore();

  const {
    activeTab,
    visibleDomains,
    currentDomain,
    currentTabItem,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    handleDomainClick,
    handleSubItemClick,
  } = useAppNavigation();

  const badgeInfo = profile ? ROLE_BADGES[profile.role] : ROLE_BADGES.COLABORADOR;

  return (
    <div className="flex h-screen w-full bg-app-bg text-ink overflow-hidden font-sans antialiased">
      <AccessibilityControlBar />

      <DesktopDomainRail
        visibleDomains={visibleDomains}
        activeDomainId={currentDomain.id}
        onDomainClick={handleDomainClick}
        onHelpClick={() => toggleHelpCenter(true)}
      />

      <DesktopSubmenu currentDomain={currentDomain} activeTab={activeTab} onSubItemClick={handleSubItemClick} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar
          domainTitle={currentDomain.title}
          tabLabel={currentTabItem?.label || activeTab}
          profile={profile}
          badgeInfo={badgeInfo}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
          onOpenCommandPalette={() => toggleCommandPalette(true)}
          onSignOut={() => signOut()}
          onProvisionCompany={() => navigate('/provisionar-empresa')}
        />

        <BillingBanner />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-app-bg">
          <PageTransition tabKey={activeTab}>
            {children}
          </PageTransition>
        </main>
      </div>

      <MobileBottomNav visibleDomains={visibleDomains} activeDomainId={currentDomain.id} onDomainClick={handleDomainClick} />

      {mobileDrawerOpen && (
        <MobileDrawer
          currentDomain={currentDomain}
          activeTab={activeTab}
          onClose={() => setMobileDrawerOpen(false)}
          onSubItemClick={handleSubItemClick}
        />
      )}

      <CommandPaletteModal isOpen={isCommandPaletteOpen} onClose={() => toggleCommandPalette(false)} />
      <UserOnboardingTour />
      <HelpCenterModal isOpen={isHelpCenterOpen} onClose={() => toggleHelpCenter(false)} />
      <ToastProvider />
    </div>
  );
};

export default AppLayout;
