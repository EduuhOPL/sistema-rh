import React from 'react';
import { m } from 'motion/react';
import { HelpCircle } from 'lucide-react';
import { VisibleDomain, DomainId } from './types';
import { GridRHMark } from '../brand/GridRHMark';

interface DesktopDomainRailProps {
  visibleDomains: VisibleDomain[];
  activeDomainId: DomainId;
  onDomainClick: (domain: VisibleDomain) => void;
  onHelpClick: () => void;
}

export const DesktopDomainRail: React.FC<DesktopDomainRailProps> = ({ visibleDomains, activeDomainId, onDomainClick, onHelpClick }) => (
  <aside
    aria-label="Barra Principal de Domínios"
    className="hidden md:flex w-[104px] bg-nav-bg text-nav-text flex-col items-center py-4 flex-shrink-0 border-r border-nav-line select-none z-30"
  >
    <div className="flex flex-col items-center mb-5 px-2">
      <div className="w-10 h-10 flex items-center justify-center mb-1.5">
        <GridRHMark size={38} ringColor="#F8FAFC" peopleColor="#60A5FA" />
      </div>
      <span className="text-[11px] font-bold text-white tracking-tight leading-none">
        Grid<span className="text-accent-hover">RH</span>
      </span>
      <span className="text-[8px] text-nav-group tracking-wider font-semibold uppercase mt-0.5">Sinal</span>
    </div>

    <nav aria-label="Domínios" className="flex-1 w-full flex flex-col items-center gap-1 px-1.5">
      {visibleDomains.map((dom) => {
        const Icon = dom.icon;
        const isActive = activeDomainId === dom.id;
        return (
          <button
            key={dom.id}
            onClick={() => onDomainClick(dom)}
            aria-current={isActive ? 'true' : undefined}
            className={`relative w-[92px] py-2.5 px-1 rounded-sm flex flex-col items-center justify-center gap-1 transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isActive ? 'text-nav-active-text font-semibold' : 'text-nav-text hover:text-white'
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
            <span className="relative z-10 text-[9.5px] tracking-tight text-center leading-tight">{dom.shortLabel}</span>
          </button>
        );
      })}
    </nav>

    <div className="w-full px-2 pt-3 border-t border-nav-line flex flex-col items-center gap-1 text-nav-group">
      <button
        onClick={onHelpClick}
        title="Central de Ajuda & Guia"
        className="w-[92px] py-2 px-2 rounded-sm text-[10.5px] flex items-center justify-center gap-1.5 text-nav-text hover:bg-nav-active/60 hover:text-white transition-colors font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <HelpCircle className="w-4 h-4" />
        <span>Ajuda</span>
      </button>
    </div>
  </aside>
);
