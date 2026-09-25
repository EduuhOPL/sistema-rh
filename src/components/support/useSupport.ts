import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';

export type TicketCategory = 'DUVIDA' | 'INCIDENTE' | 'CANCELAMENTO' | 'OUTRO';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  DUVIDA: 'Dúvida',
  INCIDENTE: 'Problema / sistema fora do ar',
  CANCELAMENTO: 'Cancelamento',
  OUTRO: 'Outro',
};
export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = { OPEN: 'Aberto', IN_PROGRESS: 'Em andamento', RESOLVED: 'Resolvido' };

export interface Ticket {
  id: string;
  companyId: string;
  category: TicketCategory;
  subject: string;
  message: string;
  status: TicketStatus;
  firstResponseDueAt: string;
  ownerResponse: string | null;
  respondedAt: string | null;
  createdAt: string;
  companyName?: string;
}

const map = (r: any): Ticket => ({
  id: r.id,
  companyId: r.company_id,
  category: r.category,
  subject: r.subject,
  message: r.message,
  status: r.status,
  firstResponseDueAt: r.first_response_due_at,
  ownerResponse: r.owner_response,
  respondedAt: r.responded_at,
  createdAt: r.created_at,
  companyName: r.companies?.nome_fantasia,
});

/** Chamados visiveis ao usuario (RLS: os que abriu, ou todos da empresa se RH; o dono ve todos). */
export function useTickets(withCompany = false) {
  return useQuery<Ticket[]>({
    queryKey: ['support-tickets', withCompany],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_tickets')
        .select(withCompany ? '*, companies(nome_fantasia)' : '*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []).map(map);
    },
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { category: TicketCategory; subject: string; message: string }) => {
      const { data: id, error } = await supabase.rpc('create_support_ticket', {
        p_category: input.category,
        p_subject: input.subject,
        p_message: input.message,
      });
      if (error) throw error;
      // aviso por e-mail ao dono; se falhar, o chamado ja esta gravado
      void supabase.functions.invoke('notify-support-ticket', { body: { ticket_id: id } }).catch(() => {});
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
  });
}

export function useRespondTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; response: string; status: TicketStatus }) => {
      const { error } = await supabase.rpc('owner_respond_ticket', { p_id: input.id, p_response: input.response, p_status: input.status });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-tickets'] }),
  });
}

export interface Announcement {
  id: string;
  kind: 'MAINTENANCE' | 'INCIDENT' | 'INFO';
  title: string;
  body: string;
  startsAt: string;
  endsAt: string | null;
}

export const ANNOUNCEMENT_LABEL: Record<Announcement['kind'], string> = { MAINTENANCE: 'Manutenção', INCIDENT: 'Incidente', INFO: 'Aviso' };

/** Avisos que ainda nao terminaram (agendados ou em andamento). Funcao publica: nenhum dado pessoal. */
export function useAnnouncements() {
  return useQuery<Announcement[]>({
    queryKey: ['announcements'],
    refetchInterval: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('active_announcements');
      if (error) throw error;
      return ((data as any[]) ?? []).map((a) => ({ id: a.id, kind: a.kind, title: a.title, body: a.body, startsAt: a.starts_at, endsAt: a.ends_at }));
    },
  });
}

export function useAnnouncementAdmin() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['announcements'] });
  const create = useMutation({
    mutationFn: async (a: { kind: Announcement['kind']; title: string; body: string; startsAt: string; endsAt: string | null }) => {
      const { error } = await supabase.from('platform_announcements').insert({
        kind: a.kind, title: a.title, body: a.body, starts_at: a.startsAt, ends_at: a.endsAt,
      });
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  const end = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('platform_announcements').update({ ends_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  return { create: create.mutateAsync, end: end.mutateAsync };
}
