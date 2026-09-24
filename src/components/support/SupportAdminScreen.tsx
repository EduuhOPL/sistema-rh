import React, { useState } from 'react';
import { useUIStore } from '../../store/useUIStore';
import {
  ANNOUNCEMENT_LABEL, Announcement, CATEGORY_LABEL, TICKET_STATUS_LABEL, TicketStatus,
  useAnnouncementAdmin, useAnnouncements, useRespondTicket, useTickets,
} from './useSupport';

const FIELD = 'w-full rounded-lg border border-line bg-app-surface px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent';
const BTN = 'rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50';
const fmt = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
/** valor de <input type="datetime-local"> -> ISO */
const toIso = (local: string) => new Date(local).toISOString();

/** Aba do DONO: chamados de todos os clientes (com prazo de resposta) e avisos de manutencao/incidente. */
export const SupportAdminScreen: React.FC = () => {
  const notify = useUIStore((s) => s.addNotification);
  const { data: tickets = [], isLoading, error } = useTickets(true);
  const respond = useRespondTicket();
  const { data: announcements = [] } = useAnnouncements();
  const ann = useAnnouncementAdmin();

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [kind, setKind] = useState<Announcement['kind']>('MAINTENANCE');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');

  const run = async (action: () => Promise<unknown>, ok: string) => {
    try {
      await action();
      notify({ type: 'success', message: ok });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível concluir.' });
    }
  };

  const now = Date.now();
  const late = (t: { status: TicketStatus; respondedAt: string | null; firstResponseDueAt: string }) =>
    t.status !== 'RESOLVED' && !t.respondedAt && new Date(t.firstResponseDueAt).getTime() < now;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12 font-sans text-ink">
      <div>
        <h1 className="text-xl font-bold">Chamados e avisos</h1>
        <p className="text-sm text-ink-muted">Responda os clientes dentro do prazo e avise sobre manutenções. Visível só para você.</p>
      </div>

      {/* ------------------------------------------------ AVISOS */}
      <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Avisos (aparecem no topo do sistema e na página /status)</h2>
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => ann.create({ kind, title, body, startsAt: startsAt ? toIso(startsAt) : new Date().toISOString(), endsAt: endsAt ? toIso(endsAt) : null }),
              'Aviso publicado.',
            ).then(() => { setTitle(''); setBody(''); setStartsAt(''); setEndsAt(''); });
          }}
        >
          <label className="text-xs font-bold">Tipo
            <select className={FIELD} value={kind} onChange={(e) => setKind(e.target.value as Announcement['kind'])}>
              {(Object.keys(ANNOUNCEMENT_LABEL) as Announcement['kind'][]).map((k) => <option key={k} value={k}>{ANNOUNCEMENT_LABEL[k]}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold">Título
            <input className={FIELD} required minLength={3} maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="text-xs font-bold sm:col-span-2">Mensagem
            <textarea className={FIELD} required minLength={3} maxLength={1000} rows={2} value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Início (vazio = agora)
            <input type="datetime-local" className={FIELD} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Fim (vazio = até você encerrar)
            <input type="datetime-local" className={FIELD} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </label>
          <div className="sm:col-span-2"><button className={`${BTN} bg-accent text-white`}>Publicar aviso</button></div>
        </form>
        {announcements.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-line p-2 text-sm">
            <span><strong>{ANNOUNCEMENT_LABEL[a.kind]}:</strong> {a.title} <span className="text-xs text-ink-muted">({fmt(a.startsAt)}{a.endsAt ? ` → ${fmt(a.endsAt)}` : ' → sem fim'})</span></span>
            <button className={`${BTN} border border-line`} onClick={() => run(() => ann.end(a.id), 'Aviso encerrado.')}>Encerrar agora</button>
          </div>
        ))}
      </section>

      {/* ------------------------------------------------ CHAMADOS */}
      <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Chamados dos clientes</h2>
        {isLoading ? <p className="text-sm text-ink-muted">Carregando…</p>
          : error ? <p className="text-sm text-crit">Não foi possível carregar os chamados.</p>
          : tickets.length === 0 ? <p className="text-sm text-ink-muted">Nenhum chamado.</p>
          : tickets.map((t) => (
            <article key={t.id} className="space-y-2 rounded-lg border border-line p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{t.companyName ?? 'Empresa'} · {t.subject}</strong>
                <span className="text-xs text-ink-muted">
                  {CATEGORY_LABEL[t.category]}{t.category === 'CANCELAMENTO' ? ' ⚠' : ''} · {TICKET_STATUS_LABEL[t.status]} · {fmt(t.createdAt)}
                  {late(t) && <strong className="ml-1 text-crit">· PRAZO VENCIDO ({fmt(t.firstResponseDueAt)})</strong>}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-ink-muted">{t.message}</p>
              {t.ownerResponse && <p className="rounded bg-accent-soft p-2 whitespace-pre-wrap">{t.ownerResponse}</p>}
              <textarea
                className={FIELD} rows={2} placeholder="Sua resposta"
                value={drafts[t.id] ?? ''} onChange={(e) => setDrafts((d) => ({ ...d, [t.id]: e.target.value }))}
              />
              <div className="flex flex-wrap gap-2">
                {(['IN_PROGRESS', 'RESOLVED'] as TicketStatus[]).map((st) => (
                  <button
                    key={st}
                    className={`${BTN} ${st === 'RESOLVED' ? 'bg-accent text-white' : 'border border-line'}`}
                    onClick={() => run(() => respond.mutateAsync({ id: t.id, response: drafts[t.id] ?? '', status: st }), st === 'RESOLVED' ? 'Chamado resolvido.' : 'Chamado em andamento.')}
                  >
                    {st === 'RESOLVED' ? 'Responder e resolver' : 'Responder (em andamento)'}
                  </button>
                ))}
              </div>
            </article>
          ))}
      </section>
    </div>
  );
};
