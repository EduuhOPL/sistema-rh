import React from 'react';
import { X } from 'lucide-react';
import { ActiveTab, VisibleDomain } from './types';

interface MobileDrawerProps {
  currentDomain: VisibleDomain;
  activeTab: ActiveTab;
  onClose: () => void;
  onSubItemClick: (tabId: ActiveTab) => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({ currentDomain, activeTab, onClose, onSubItemClick }) => (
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
        <button onClick={onClose} className="p-1 text-ink-muted hover:text-ink rounded">
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label={`Seções de ${currentDomain.title}`} className="p-3 space-y-1 overflow-y-auto">
        {currentDomain.allowedItems.map((item, idx, arr) => {
          const isItemActive = activeTab === item.id;
          return (
            <React.Fragment key={item.id}>
              {item.group && item.group !== arr[idx - 1]?.group && (
                <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-ink-faint">{item.group}</p>
              )}
            <button
              onClick={() => onSubItemClick(item.id)}
              aria-current={isItemActive ? 'page' : undefined}
              className={`w-full min-h-[44px] px-3 py-2 rounded-sm flex items-center justify-between text-left text-sm transition-colors ${
                isItemActive ? 'bg-accent-soft text-accent font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="bg-warn-soft text-warn rounded-full px-2 py-0.5 text-xs font-bold tabular-nums">{item.badge}</span>
              )}
            </button>
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  </div>
);
