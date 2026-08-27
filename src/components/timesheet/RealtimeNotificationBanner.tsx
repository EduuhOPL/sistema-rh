import React from 'react';

interface RealtimeNotificationBannerProps {
  notification: { status: 'APPROVED' | 'REJECTED'; message: string; timestamp: string };
  onDismiss: () => void;
}

export const RealtimeNotificationBanner: React.FC<RealtimeNotificationBannerProps> = ({
  notification,
  onDismiss,
}) => (
  <div
    className={`p-4 rounded-xl border flex items-center justify-between gap-4 shadow-md ${
      notification.status === 'APPROVED'
        ? 'bg-ok-soft border-ok/30 text-ok'
        : 'bg-crit-soft border-crit/30 text-crit'
    }`}
  >
    <div className="flex items-center gap-3">
      <span className="w-3 h-3 rounded-full bg-ok animate-ping" />
      <div>
        <strong className="text-xs font-bold block">
          {notification.status === 'APPROVED'
            ? '✓ Atualização em Tempo Real (Aprovado)'
            : '✕ Atualização em Tempo Real (Rejeitado)'}
        </strong>
        <p className="text-xs">{notification.message}</p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-mono text-ink-muted">{notification.timestamp}</span>
      <button
        onClick={onDismiss}
        className="text-xs font-bold px-2 py-1 bg-app-surface hover:bg-app-raised rounded border border-line"
      >
        ✕
      </button>
    </div>
  </div>
);
