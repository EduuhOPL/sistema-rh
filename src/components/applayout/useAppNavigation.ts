import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ActiveTab, DomainId, NavSubItem, VisibleDomain } from './types';
import { DOMAINS, TAB_DOMAIN } from './domains';
import { useNavBadgeCounts } from './useNavBadgeCounts';

export function useAppNavigation() {
  const { profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = (location.pathname.replace(/^\//, '') || 'dashboard') as ActiveTab;
  const onTabChange = (tab: ActiveTab) => navigate(`/${tab}`);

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
  const badgeCounts = useNavBadgeCounts(userRole);

  const isItemAllowed = (item: NavSubItem): boolean => {
    if (item.platformOwnerOnly) return Boolean(profile?.isPlatformOwner);
    if (!item.requiredRole) return true;
    if (item.requiredRole === 'GESTOR') return userRole === 'GESTOR' || userRole === 'RH_ADMIN';
    if (item.requiredRole === 'RH_ADMIN') return userRole === 'RH_ADMIN';
    return true;
  };

  // Domínios visíveis para o papel atual, com badges de contagem real (não hardcoded)
  const visibleDomains: VisibleDomain[] = useMemo(() => {
    return DOMAINS.map((domain) => ({
      ...domain,
      allowedItems: domain.items.filter(isItemAllowed).map((item) => ({
        ...item,
        badge: badgeCounts[item.id] ?? item.badge,
      })),
    })).filter((domain) => domain.allowedItems.length > 0);
  }, [userRole, badgeCounts]);

  const currentDomain: VisibleDomain = useMemo(() => {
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

  const handleDomainClick = (domain: VisibleDomain) => {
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

  return {
    activeTab,
    visibleDomains,
    currentDomain,
    currentTabItem,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    handleDomainClick,
    handleSubItemClick,
  };
}
