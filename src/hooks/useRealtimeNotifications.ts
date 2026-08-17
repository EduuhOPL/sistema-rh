import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useUIStore, ToastNotification } from '../store/useUIStore';

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'success' | 'warning' | 'error';
  linkTab?: string;
}

export function useRealtimeNotifications() {
  const { profile } = useAuth();
  const addNotification = useUIStore((s) => s.addNotification);
  const [unreadCount, setUnreadCount] = useState<number>(2);
  const [notificationsList, setNotificationsList] = useState<SystemNotification[]>([
    {
      id: 'notif-1',
      title: 'Ajuste de Ponto Aprovado',
      message: 'Sua solicitação de ajuste do dia 10/08 foi aprovada pelo gestor.',
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      read: false,
      type: 'success',
      linkTab: 'espelho',
    },
    {
      id: 'notif-2',
      title: 'Novo Treinamento Atribuído',
      message: 'Você foi matriculado no curso "Compliance & Segurança de Dados".',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      read: false,
      type: 'info',
      linkTab: 'treinamentos',
    },
  ]);

  useEffect(() => {
    if (!profile || !isSupabaseConfigured) return;

    // Assina canal WebSockets do Supabase para time_adjustments
    const channel = supabase
      .channel(`user-notifications-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'time_adjustments',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          const newStatus = payload.new.status;
          const isApproved = newStatus === 'APPROVED';

          const newNotif: SystemNotification = {
            id: `realtime-${Date.now()}`,
            title: isApproved ? 'Ajuste Aprovado' : 'Ajuste Rejeitado',
            message: isApproved
              ? 'Sua solicitação de ajuste de ponto foi APROVADA pelo gestor.'
              : 'Sua solicitação de ajuste de ponto foi REJEITADA.',
            timestamp: new Date().toISOString(),
            read: false,
            type: isApproved ? 'success' : 'error',
            linkTab: 'espelho',
          };

          setNotificationsList((prev) => [newNotif, ...prev]);
          setUnreadCount((prev) => prev + 1);

          addNotification({
            type: isApproved ? 'success' : 'error',
            title: newNotif.title,
            message: newNotif.message,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile, addNotification]);

  const markAllAsRead = () => {
    setNotificationsList((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const markAsRead = (id: string) => {
    setNotificationsList((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  return {
    notifications: notificationsList,
    unreadCount,
    markAllAsRead,
    markAsRead,
  };
}
