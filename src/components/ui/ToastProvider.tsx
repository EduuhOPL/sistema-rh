import React from 'react';
import { useUIStore, ToastNotification } from '../../store/useUIStore';
import { AnimatePresence, m } from 'motion/react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const ICONS: Record<ToastNotification['type'], React.ElementType> = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const TYPE_STYLES: Record<
  ToastNotification['type'],
  { border: string; iconColor: string; bgAccent: string }
> = {
  success: {
    border: 'border-ok/30',
    iconColor: 'text-ok',
    bgAccent: 'bg-ok-soft',
  },
  error: {
    border: 'border-crit/30',
    iconColor: 'text-crit',
    bgAccent: 'bg-crit-soft',
  },
  warning: {
    border: 'border-warn/30',
    iconColor: 'text-warn',
    bgAccent: 'bg-warn-soft',
  },
  info: {
    border: 'border-accent/30',
    iconColor: 'text-accent',
    bgAccent: 'bg-accent-soft',
  },
};

export const ToastProvider: React.FC = () => {
  const { notifications, removeNotification } = useUIStore();

  // Limita a exibição a no máximo 3 toasts empilhados simultaneamente
  const visibleNotifications = notifications.slice(-3);

  return (
    <div
      aria-live="polite"
      aria-label="Notificações do sistema"
      className="fixed bottom-6 right-6 z-50 flex flex-col-reverse gap-2.5 pointer-events-none max-w-sm w-full font-sans"
    >
      <AnimatePresence mode="popLayout">
        {visibleNotifications.map((notif) => {
          const Icon = ICONS[notif.type] || Info;
          const styles = TYPE_STYLES[notif.type] || TYPE_STYLES.info;

          return (
            <m.div
              key={notif.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.92, transition: { duration: 0.2 } }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
              className={`pointer-events-auto bg-app-surface border ${styles.border} p-3.5 rounded-xl shadow-lg flex items-start gap-3 text-ink backdrop-blur-sm`}
            >
              <div className={`p-1.5 rounded-lg ${styles.bgAccent} ${styles.iconColor} flex-shrink-0 mt-0.5`}>
                <Icon className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                {notif.title && (
                  <h4 className="text-xs font-bold text-ink leading-snug truncate">
                    {notif.title}
                  </h4>
                )}
                <p className="text-[11px] text-ink-muted leading-relaxed line-clamp-3 mt-0.5">
                  {notif.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => removeNotification(notif.id)}
                aria-label="Fechar notificação"
                className="p-1 rounded text-ink-faint hover:text-ink hover:bg-app-raised transition-colors flex-shrink-0 -mr-1 -mt-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </m.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default ToastProvider;
