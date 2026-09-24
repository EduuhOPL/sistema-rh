import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GridRHMark } from '../brand/GridRHMark';
import { ANNOUNCEMENT_LABEL, Announcement } from './useSupport';

interface Health {
  status: 'ok' | 'degraded';
  checked_at: string;
  checks: { database: { ok: boolean; ms: number } };
  announcements: Array<{ id: string; kind: Announcement['kind']; title: string; body: string; starts_at: string; ends_at: string | null }>;
}

const fmt = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Pagina publica /status: estado atual medido agora (funcao health) + avisos de manutencao/incidente. */
export const StatusPage: React.FC = () => {
  const navigate = useNavigate();
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = 'Status — Grid RH';
    const url = `${(import.meta as any).env?.VITE_SUPABASE_URL}/functions/v1/health`;
    fetch(url, { headers: { apikey: (import.meta as any).env?.VITE_SUPABASE_ANON_KEY ?? '' } })
      .then(async (res) => setHealth((await res.json()) as Health))
      .catch(() => setFailed(true));
  }, []);

  const ok = health?.status === 'ok';
  return (
    <div className="min-h-screen bg-nav-bg font-sans text-slate-200">
      <header className="border-b border-nav-line/60">
        <div className="mx-auto flex h-16 w-full max-w-[800px] items-center justify-between px-6">
          <a href="/" className="flex items-center gap-2 text-white">
            <GridRHMark size={28} ringColor="#F8FAFC" peopleColor="#60A5FA" />
            <span className="text-lg font-semibold tracking-tight">Grid RH</span>
          </a>
          <button className="rounded-[6px] border border-nav-line px-4 py-2 text-sm text-white hover:border-white" onClick={() => navigate('/')}>Voltar</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[800px] space-y-8 px-6 py-16">
        <h1 className="text-3xl text-white" style={{ letterSpacing: '-0.03em' }}>Status do sistema</h1>

        <div className={`rounded-2xl border p-6 ${failed || (health && !ok) ? 'border-rose-400/40' : 'border-nav-line'}`}>
          {failed ? (
            <p className="text-rose-300">Não foi possível medir o estado agora. Tente de novo em instantes.</p>
          ) : !health ? (
            <p className="text-nav-text">Verificando…</p>
          ) : (
            <>
              <p className={`text-lg font-semibold ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                {ok ? 'Todos os sistemas operacionais' : 'Instabilidade no sistema'}
              </p>
              <p className="mt-1 text-sm text-nav-text">
                Banco de dados: {health.checks.database.ok ? `operacional (${health.checks.database.ms} ms)` : 'indisponível'} · medido em {fmt(health.checked_at)}
              </p>
            </>
          )}
        </div>

        <section className="space-y-3">
          <h2 className="text-lg text-white">Avisos</h2>
          {health && health.announcements.length === 0 && <p className="text-sm text-nav-text">Nenhuma manutenção ou incidente no momento.</p>}
          {health?.announcements.map((a) => (
            <div key={a.id} className="rounded-2xl border border-nav-line p-4">
              <p className="text-sm font-semibold text-white">{ANNOUNCEMENT_LABEL[a.kind]}: {a.title}</p>
              <p className="mt-1 text-sm text-nav-text">{a.body}</p>
              <p className="mt-1 font-mono text-xs text-nav-group">{fmt(a.starts_at)}{a.ends_at ? ` → ${fmt(a.ends_at)}` : ''}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
};
