import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useUIStore } from '../../store/useUIStore';
import { Pagination } from '../ui/Pagination';

type ContactStatus = 'NOVO' | 'EM_CONTATO' | 'CONVERTIDO' | 'DESCARTADO';

const STATUS_LABEL: Record<ContactStatus, string> = {
  NOVO: 'Novo',
  EM_CONTATO: 'Em contato',
  CONVERTIDO: 'Virou cliente',
  DESCARTADO: 'Descartado',
};

interface ContactRow {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  phone: string | null;
  company: string;
  employeesRange: string;
  message: string | null;
  status: ContactStatus;
}

const PAGE_SIZE = 20;
const FIELD = 'rounded-lg border border-line bg-app-surface px-2 py-1.5 text-sm text-ink focus:outline-none focus:border-accent';
const BTN = 'rounded-lg border border-line px-3 py-1.5 text-xs font-bold disabled:opacity-50';

/** Contatos vindos da landing page (so o dono da plataforma). */
export const ContactsAdminScreen: React.FC = () => {
  const navigate = useNavigate();
  const notify = useUIStore((s) => s.addNotification);
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);

  const { data, isLoading, error } = useQuery({
    queryKey: ['contact-requests', page],
    queryFn: async () => {
      const { data: rows, count, error: queryError } = await supabase
        .from('contact_requests')
        .select('id, created_at, name, email, phone, company, employees_range, message, status', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      if (queryError) throw queryError;
      return {
        total: count ?? 0,
        rows: (rows ?? []).map(
          (r: any): ContactRow => ({
            id: r.id,
            createdAt: r.created_at,
            name: r.name,
            email: r.email,
            phone: r.phone,
            company: r.company,
            employeesRange: r.employees_range,
            message: r.message,
            status: r.status,
          }),
        ),
      };
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['contact-requests'] });

  const setStatus = useMutation({
    mutationFn: async (input: { id: string; status: ContactStatus }) => {
      const { error: updateError } = await supabase.from('contact_requests').update({ status: input.status }).eq('id', input.id);
      if (updateError) throw updateError;
    },
    onSuccess: refresh,
    onError: (err: any) => notify({ type: 'error', message: err?.message || 'Não foi possível atualizar.' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error: deleteError } = await supabase.from('contact_requests').delete().eq('id', id);
      if (deleteError) throw deleteError;
    },
    onSuccess: () => {
      refresh();
      notify({ type: 'success', message: 'Contato excluído.' });
    },
    onError: (err: any) => notify({ type: 'error', message: err?.message || 'Não foi possível excluir.' }),
  });

  const rows = data?.rows ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12 font-sans text-ink">
      <div>
        <h1 className="text-xl font-bold">Contatos da landing page</h1>
        <p className="text-sm text-ink-muted">Pessoas que pediram contato pelo site. Visível só para você.</p>
      </div>

      {error && <div className="rounded-lg bg-crit-soft p-3 text-sm text-crit">{(error as Error).message}</div>}

      {isLoading ? (
        <p className="text-sm text-ink-muted">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-ink-muted">Nenhum contato recebido ainda.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.id} className="rounded-xl border border-line bg-app-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.name} <span className="font-normal text-ink-muted">· {r.company}</span></p>
                  <p className="text-sm text-ink-muted">
                    {r.email}{r.phone ? ` · ${r.phone}` : ''} · {r.employeesRange} colaboradores · {new Date(r.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>
                <select
                  aria-label={`Status do contato de ${r.name}`}
                  value={r.status}
                  disabled={setStatus.isPending}
                  onChange={(e) => setStatus.mutate({ id: r.id, status: e.target.value as ContactStatus })}
                  className={FIELD}
                >
                  {(Object.keys(STATUS_LABEL) as ContactStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>

              {r.message && <p className="mt-3 whitespace-pre-wrap text-sm">{r.message}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  className={BTN}
                  href={`mailto:${r.email}?subject=${encodeURIComponent('Grid RH')}`}
                >
                  Responder por e-mail
                </a>
                <button className={BTN} onClick={() => navigate('/empresas')}>Criar empresa</button>
                <button
                  className={`${BTN} text-crit`}
                  disabled={remove.isPending}
                  onClick={() => {
                    if (window.confirm(`Excluir o contato de ${r.name}? Esta ação não pode ser desfeita.`)) remove.mutate(r.id);
                  }}
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={data?.total ?? 0} onChange={setPage} />
    </div>
  );
};
