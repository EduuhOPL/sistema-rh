import React from 'react';
import { m } from 'motion/react';
import { ActiveTab, VisibleDomain } from './types';

interface DesktopSubmenuProps {
  currentDomain: VisibleDomain;
  activeTab: ActiveTab;
  onSubItemClick: (tabId: ActiveTab) => void;
}

export const DesktopSubmenu: React.FC<DesktopSubmenuProps> = ({ currentDomain, activeTab, onSubItemClick }) => (
  <aside
    aria-label={`Seções de ${currentDomain.title}`}
    className="hidden md:flex w-[206px] bg-app-surface border-r border-line flex-col flex-shrink-0 select-none z-20"
  >
    <div className="p-3.5 border-b border-line bg-app-raised flex-shrink-0">
      <h2 className="text-sm font-bold text-ink leading-snug font-sans">{currentDomain.title}</h2>
      <p className="text-[10.5px] text-ink-faint mt-0.5 leading-tight line-clamp-2 font-sans">{currentDomain.subtitle}</p>
    </div>

    <nav aria-label={`Seções de ${currentDomain.title}`} className="flex-1 p-2 space-y-0.5 overflow-y-auto">
      {currentDomain.allowedItems.map((item, idx, arr) => {
        const isItemActive = activeTab === item.id;
        return (
          <React.Fragment key={item.id}>
            {item.group && item.group !== arr[idx - 1]?.group && (
              <p className="px-2.5 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-ink-faint first:pt-1">{item.group}</p>
            )}
          <button
            onClick={() => onSubItemClick(item.id)}
            aria-current={isItemActive ? 'page' : undefined}
            className={`relative w-full min-h-[38px] px-2.5 py-1.5 rounded-sm flex items-center justify-between gap-1.5 text-left text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              isItemActive ? 'text-accent font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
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
          </React.Fragment>
        );
      })}
    </nav>

    <div className="p-2.5 border-t border-line bg-app-raised text-[10px] text-ink-faint text-center font-sans flex-shrink-0">
      Grid RH
    </div>
  </aside>
);
