import React, { useState } from 'react';
import { useUIStore } from '../../store/useUIStore';
import { CATEGORY_LABEL, TICKET_STATUS_LABEL, TicketCategory, useCreateTicket, useTickets } from './useSupport';

const FIELD = 'w-full rounded-lg border border-line bg-app-surface px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent';
const fmt = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Suporte dentro do sistema (gestor/RH): abre chamado e acompanha a resposta, com o prazo de 1a resposta visivel. */
export const SupportScreen: React.FC = () => {
  const notify = useUIStore((s) => s.addNotification);
  const { data: tickets = [], isLoading, error } = useTickets();
  const create = useCreateTicket();
  const [category, setCategory] = useState<TicketCategory>('DUVIDA');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({ category, subject, message });
      setSubject('');
      setMessage('');
      notify({ type: 'success', message: 'Chamado aberto. Você acompanha a resposta aqui.' });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível abrir o chamado.' });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12 font-sans text-ink">
      <div>
        <h1 className="text-xl font-bold">Suporte</h1>
        <p className="text-sm text-ink-muted">Abra um chamado e acompanhe a resposta. Problemas com o sistema fora do ar têm prazo de resposta menor.</p>
      </div>

      <form onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Novo chamado</h2>
        <label className="block text-xs font-bold">Tipo
          <select className={FIELD} value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
            {(Object.keys(CATEGORY_LABEL) as TicketCategory[]).map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </label>
        <label className="block text-xs font-bold">Assunto
          <input className={FIELD} required minLength={3} maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="block text-xs font-bold">Descreva
          <textarea className={FIELD} required minLength={3} maxLength={4000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <button disabled={create.isPending} className="rounded-lg bg-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
          {create.isPending ? 'Enviando…' : 'Abrir chamado'}
        </button>
      </form>

      <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Meus chamados</h2>
        {isLoading ? <p className="text-sm text-ink-muted">Carregando…</p>
          : error ? <p className="text-sm text-crit">Não foi possível carregar os chamados.</p>
          : tickets.length === 0 ? <p className="text-sm text-ink-muted">Nenhum chamado ainda.</p>
          : tickets.map((t) => (
            <article key={t.id} className="space-y-2 rounded-lg border border-line p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{t.subject}</strong>
                <span className="text-xs text-ink-muted">{CATEGORY_LABEL[t.category]} · {TICKET_STATUS_LABEL[t.status]} · aberto em {fmt(t.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap text-ink-muted">{t.message}</p>
              {t.ownerResponse ? (
                <div className="rounded bg-accent-soft p-2">
                  <p className="text-xs font-bold">Resposta do suporte{t.respondedAt ? ` (${fmt(t.respondedAt)})` : ''}</p>
                  <p className="whitespace-pre-wrap">{t.ownerResponse}</p>
                </div>
              ) : t.status !== 'RESOLVED' ? (
                <p className="text-xs text-ink-muted">Previsão da primeira resposta até {fmt(t.firstResponseDueAt)}.</p>
              ) : null}
            </article>
          ))}
      </section>
    </div>
  );
};
