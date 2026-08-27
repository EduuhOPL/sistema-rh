import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'success' | 'warning' | 'error';
  linkTab?: string;
}

export const INITIAL_NOTIFICATIONS: SystemNotification[] = [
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
];

export function useRealtimeNotifications() {
  const { profile } = useAuth();
  const addNotification = useUIStore((s) => s.addNotification);
  const queryClient = useQueryClient();

  const { data: notifications = INITIAL_NOTIFICATIONS } = useQuery<SystemNotification[]>({
    queryKey: ['system_notifications'],
    queryFn: () => INITIAL_NOTIFICATIONS,
    staleTime: Infinity,
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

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

          queryClient.setQueryData<SystemNotification[]>(['system_notifications'], (old) => [
            newNotif,
            ...(old ?? INITIAL_NOTIFICATIONS),
          ]);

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
  }, [profile, addNotification, queryClient]);

  const markAllAsRead = () => {
    queryClient.setQueryData<SystemNotification[]>(['system_notifications'], (old) => {
      const list = old ?? INITIAL_NOTIFICATIONS;
      return list.map((n) => ({ ...n, read: true }));
    });
  };

  const markAsRead = (id: string) => {
    queryClient.setQueryData<SystemNotification[]>(['system_notifications'], (old) => {
      const list = old ?? INITIAL_NOTIFICATIONS;
      return list.map((n) => (n.id === id ? { ...n, read: true } : n));
    });
  };

  return {
    notifications,
    unreadCount,
    markAllAsRead,
    markAsRead,
  };
}
