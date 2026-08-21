import React, { useState, useRef, useEffect } from 'react';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';
import { Badge } from '../ui/Badge';
import { Bell } from 'lucide-react';

export interface NotificationBellProps {
  onNavigateTab?: (tab: string) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ onNavigateTab }) => {
  const { notifications, unreadCount, markAllAsRead, markAsRead } = useRealtimeNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative font-sans" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-1.5 text-ink-muted hover:text-ink hover:bg-app-raised rounded transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        title="Notificações"
      >
        <Bell className="w-4 h-4" />

        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-crit text-white text-[9px] font-bold rounded-full flex items-center justify-center animate-pulse tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-app-surface rounded-xl shadow-lg border border-line z-50 overflow-hidden animate-fadeIn text-xs">
          <div className="px-4 py-3 border-b border-line flex items-center justify-between bg-app-raised">
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-ink">Central de Notificações</h4>
              {unreadCount > 0 && <Badge variant="danger" size="sm">{unreadCount} novas</Badge>}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] font-semibold text-accent hover:underline"
              >
                Marcar todas como lidas
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-line">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">Nenhuma notificação recente.</div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    markAsRead(item.id);
                    if (item.linkTab) {
                      if (typeof (window as any).__setTab === 'function') {
                        (window as any).__setTab(item.linkTab);
                      }
                      if (onNavigateTab) onNavigateTab(item.linkTab);
                    }
                    setIsOpen(false);
                  }}
                  className={`p-3.5 hover:bg-app-raised transition-colors cursor-pointer flex gap-3 items-start ${
                    !item.read ? 'bg-accent-soft/30' : ''
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                      item.type === 'success'
                        ? 'bg-ok'
                        : item.type === 'error'
                        ? 'bg-crit'
                        : 'bg-accent'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-ink truncate">{item.title}</h5>
                      <span className="text-[10px] text-ink-faint font-mono tabular-nums">
                        {new Date(item.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5 leading-snug">{item.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
