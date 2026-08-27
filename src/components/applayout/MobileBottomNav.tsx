import React from 'react';
import { DomainId, VisibleDomain } from './types';

interface MobileBottomNavProps {
  visibleDomains: VisibleDomain[];
  activeDomainId: DomainId;
  onDomainClick: (domain: VisibleDomain) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ visibleDomains, activeDomainId, onDomainClick }) => (
  <nav
    aria-label="Navegação Mobile"
    className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-nav-bg border-t border-nav-line flex items-center justify-around px-1 z-40"
  >
    {visibleDomains.map((dom) => {
      const Icon = dom.icon;
      const isActive = activeDomainId === dom.id;
      return (
        <button
          key={dom.id}
          onClick={() => onDomainClick(dom)}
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
);
