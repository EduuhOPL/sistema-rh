import React, { useEffect, useMemo, useState } from 'react';
import { useUIStore } from '../../store/useUIStore';
import { annualPriceCents, BillingSettings, computeMonthlyPriceCents, formatBRL, validateSettings } from '../../lib/billing/pricing';
import { STATUS_LABEL, SubscriptionState, SyncRow, useBillingAdmin } from './useBillingData';

const FIELD = 'w-full rounded-lg border border-line bg-app-surface px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent';
const BTN = 'rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50';
const STATES = Object.keys(STATUS_LABEL) as SubscriptionState[];

interface TierRow {
  to: string; // vazio = sem limite (ultima faixa)
  price: string; // em reais
}

const toReais = (cents: number) => (cents / 100).toFixed(2);
const toCents = (reais: string) => Math.round(Number(reais.replace(',', '.')) * 100);
const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—');

/** Tela do DONO da plataforma: define precos/regras e gerencia a assinatura de cada empresa cliente. */
export const BillingAdminScreen: React.FC = () => {
  const notify = useUIStore((s) => s.addNotification);
  const { settings, companies, loading, error, saveSettings, updateSubscription, activateAsaas, syncAsaas } = useBillingAdmin();
  const [syncRows, setSyncRows] = useState<SyncRow[] | null>(null);

  const [minPrice, setMinPrice] = useState('');
  const [minIncluded, setMinIncluded] = useState('');
  const [tiers, setTiers] = useState<TierRow[]>([]);
  const [trialDays, setTrialDays] = useState('');
  const [graceDays, setGraceDays] = useState('');
  const [monthsFree, setMonthsFree] = useState('');
  const [busy, setBusy] = useState(false);

  // carrega os valores salvos no formulario
  useEffect(() => {
    if (!settings) return;
    setMinPrice(toReais(settings.min_price_cents));
    setMinIncluded(String(settings.min_included_employees));
    setTiers(settings.tiers.map((t) => ({ to: t.to === null ? '' : String(t.to), price: toReais(t.price_cents) })));
    setTrialDays(String(settings.trial_days));
    setGraceDays(String(settings.grace_days));
    setMonthsFree(String(settings.annual_months_free));
  }, [settings]);

  // monta as configuracoes a partir do formulario (faixas contiguas: "de" e calculado)
  const draft: BillingSettings | null = useMemo(() => {
    if (!settings) return null;
    const included = Number(minIncluded);
    let from = included + 1;
    const built = tiers.map((row, i) => {
      const last = i === tiers.length - 1;
      const to = last || row.to.trim() === '' ? null : Number(row.to);
      const tier = { from, to, price_cents: toCents(row.price) };
      from = (to ?? from) + 1;
      return tier;
    });
    return {
      is_configured: settings.is_configured,
      min_price_cents: toCents(minPrice),
      min_included_employees: included,
      tiers: built,
      trial_days: Number(trialDays),
      grace_days: Number(graceDays),
      annual_months_free: Number(monthsFree),
    };
  }, [settings, minPrice, minIncluded, tiers, trialDays, graceDays, monthsFree]);

  const validation = draft ? validateSettings(draft) : null;
  const numbersOk = draft && [draft.min_price_cents, draft.min_included_employees, draft.trial_days, draft.grace_days, draft.annual_months_free].every(Number.isFinite);

  const run = async (action: () => Promise<void>, ok: string) => {
    setBusy(true);
    try {
      await action();
      notify({ type: 'success', message: ok });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível concluir.' });
    } finally {
      setBusy(false);
    }
  };

  const save = (confirmPrices: boolean) => {
    if (!draft || validation || !numbersOk) return;
    run(
      () => saveSettings({ ...draft, is_configured: confirmPrices || draft.is_configured }),
      confirmPrices ? 'Valores confirmados. A cobrança real pode ser habilitada.' : 'Configuração salva.',
    );
  };

  const setTierField = (i: number, patch: Partial<TierRow>) =>
    setTiers((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  // A faixa que era a ultima ganha um limite (100 acima do inicio dela) e a nova vira a ultima (sem limite)
  const addTier = () =>
    setTiers((rows) => {
      const prev = rows[rows.length - 1];
      const prevFrom = draft?.tiers[rows.length - 1]?.from ?? Number(minIncluded) + 1;
      return [...rows.slice(0, -1), { ...prev, to: String(prevFrom + 99) }, { to: '', price: prev?.price ?? '0' }];
    });

  if (loading) return <p className="text-sm text-ink-muted">Carregando…</p>;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12 font-sans text-ink">
      <div>
        <h1 className="text-xl font-bold">Assinaturas & Planos</h1>
        <p className="text-sm text-ink-muted">Defina o preço e acompanhe a assinatura de cada empresa cliente.</p>
      </div>

      {error && <div className="rounded-lg bg-crit-soft p-3 text-sm text-crit">{error}</div>}

      {settings && !settings.is_configured && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Os valores abaixo são <strong>exemplos</strong>. Ajuste e clique em <strong>"Confirmar valores"</strong> para marcá-los
          como definitivos; só então a cobrança real pelo gateway pode ser habilitada.
        </div>
      )}

      {/* ------------------------------------------------ PRECOS */}
      <section className="space-y-4 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Preço e regras</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-xs font-bold">Mínimo mensal (R$)
            <input className={FIELD} inputMode="decimal" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Colaboradores inclusos no mínimo
            <input className={FIELD} inputMode="numeric" value={minIncluded} onChange={(e) => setMinIncluded(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Meses grátis no plano anual
            <input className={FIELD} inputMode="numeric" value={monthsFree} onChange={(e) => setMonthsFree(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Dias de teste grátis
            <input className={FIELD} inputMode="numeric" value={trialDays} onChange={(e) => setTrialDays(e.target.value)} />
          </label>
          <label className="text-xs font-bold">Dias de carência após o vencimento
            <input className={FIELD} inputMode="numeric" value={graceDays} onChange={(e) => setGraceDays(e.target.value)} />
          </label>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase text-ink-muted">Faixas por colaborador (acima do incluso)</h3>
          {draft?.tiers.map((t, i) => {
            const last = i === tiers.length - 1;
            return (
              <div key={i} className="flex flex-wrap items-end gap-2 text-sm">
                <span className="w-28 pb-2 text-ink-muted">de {t.from}</span>
                <label className="text-xs font-bold">até
                  <input
                    className={`${FIELD} w-24`}
                    inputMode="numeric"
                    disabled={last}
                    placeholder={last ? 'sem limite' : ''}
                    value={last ? '' : tiers[i].to}
                    onChange={(e) => setTierField(i, { to: e.target.value })}
                  />
                </label>
                <label className="text-xs font-bold">R$ por colaborador
                  <input className={`${FIELD} w-28`} inputMode="decimal" value={tiers[i].price} onChange={(e) => setTierField(i, { price: e.target.value })} />
                </label>
                {tiers.length > 1 && (
                  <button className={`${BTN} border border-line`} onClick={() => setTiers((rows) => rows.filter((_, idx) => idx !== i))}>Remover</button>
                )}
              </div>
            );
          })}
          <button className={`${BTN} border border-line`} onClick={addTier}>
            Adicionar faixa
          </button>
        </div>

        {(validation || !numbersOk) && <p className="rounded bg-crit-soft p-2 text-xs text-crit">{validation ?? 'Preencha todos os números.'}</p>}

        {draft && !validation && numbersOk && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-ink-muted">
                <tr><th className="py-1">Colaboradores</th><th>Mensal</th><th>Por pessoa</th><th>Anual</th></tr>
              </thead>
              <tbody>
                {[10, 50, 200, 500].map((n) => {
                  const monthly = computeMonthlyPriceCents(n, draft);
                  return (
                    <tr key={n} className="border-t border-line">
                      <td className="py-1">{n}</td>
                      <td>{formatBRL(monthly)}</td>
                      <td>{formatBRL(Math.round(monthly / n))}</td>
                      <td>{formatBRL(annualPriceCents(monthly, draft.annual_months_free))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button disabled={busy || !!validation || !numbersOk} onClick={() => save(false)} className={`${BTN} border border-line`}>Salvar</button>
          <button disabled={busy || !!validation || !numbersOk} onClick={() => save(true)} className={`${BTN} bg-accent text-white`}>
            {settings?.is_configured ? 'Salvar e manter confirmado' : 'Confirmar valores'}
          </button>
        </div>
      </section>

      {/* ------------------------------------------------ EMPRESAS */}
      <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Empresas clientes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-ink-muted">
              <tr><th className="py-2">Empresa</th><th>Status</th><th>Colab.</th><th>Mensal</th><th>Prazo</th><th>Isenta</th><th>Cobrança (Asaas)</th><th /></tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.companyId} className="border-t border-line align-top">
                  <td className="py-2 pr-3 font-medium">{c.name}{c.blocked && <span className="ml-2 rounded bg-crit-soft px-1.5 text-[10px] text-crit">BLOQUEADA</span>}</td>
                  <td className="pr-3">
                    <select
                      disabled={busy}
                      value={c.status ?? 'TRIAL'}
                      onChange={(e) => run(() => updateSubscription({ companyId: c.companyId, patch: { status: e.target.value as SubscriptionState } }), 'Status atualizado.')}
                      className={`${FIELD} w-36`}
                    >
                      {STATES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </td>
                  <td className="pr-3">{c.employees}</td>
                  <td className="pr-3">{formatBRL(c.monthlyPriceCents)}</td>
                  <td className="pr-3 text-xs text-ink-muted">
                    {c.status === 'TRIAL' && <>teste até {fmtDate(c.trialEndsAt)}</>}
                    {c.status === 'PAST_DUE' && <>carência até {fmtDate(c.graceUntil)}</>}
                  </td>
                  <td className="pr-3">
                    <input
                      type="checkbox"
                      checked={c.isExempt}
                      disabled={busy}
                      onChange={(e) => run(() => updateSubscription({ companyId: c.companyId, patch: { is_exempt: e.target.checked } }), 'Isenção atualizada.')}
                      aria-label={`Isentar ${c.name}`}
                    />
                  </td>
                  <td className="pr-3">
                    {c.asaasSubscriptionId ? (
                      <span className="text-xs text-ok">Ativa ({c.asaasSubscriptionId})</span>
                    ) : (
                      <button
                        disabled={busy}
                        className={`${BTN} border border-line`}
                        onClick={() => {
                          const email = window.prompt('E-mail de cobrança (deixe em branco para usar o do RH_ADMIN):', c.billingEmail ?? '');
                          if (email === null) return;
                          run(
                            () => activateAsaas({ companyId: c.companyId, billingEmail: email.trim() || undefined }),
                            'Cobrança automática ativada no Asaas.'
                          );
                        }}
                      >
                        Ativar cobrança
                      </button>
                    )}
                  </td>
                  <td className="text-right">
                    {c.status === 'TRIAL' && (
                      <button
                        disabled={busy}
                        className={`${BTN} border border-line`}
                        onClick={() => {
                          const base = c.trialEndsAt && new Date(c.trialEndsAt) > new Date() ? new Date(c.trialEndsAt) : new Date();
                          base.setDate(base.getDate() + 7);
                          run(() => updateSubscription({ companyId: c.companyId, patch: { trial_ends_at: base.toISOString() } }), 'Teste estendido em 7 dias.');
                        }}
                      >
                        +7 dias
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-ink-muted">
          Empresa <strong>isenta</strong> nunca é bloqueada (use para a sua própria empresa e cortesias). Todas as alterações ficam na auditoria.
        </p>
      </section>

      {/* ------------------------------------------------ SINCRONIZAR VALORES */}
      <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Sincronizar valores com o Asaas</h2>
        <p className="text-xs text-ink-muted">
          O valor da assinatura no Asaas é fixado na ativação e não acompanha contratações e desligamentos. Aqui você compara com o número
          atual de colaboradores ativos e, se concordar, atualiza. Só afeta as <strong>próximas</strong> cobranças (a já emitida não muda).
          Comece sempre pela prévia: ela não altera nada.
        </p>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} className={`${BTN} border border-line`} onClick={() => run(async () => setSyncRows(await syncAsaas(false)), 'Prévia gerada. Nada foi alterado.')}>
            Ver o que mudaria (prévia)
          </button>
          {syncRows?.some((r) => r.action === 'UPDATE') && (
            <button
              disabled={busy}
              className={`${BTN} bg-accent text-white`}
              onClick={() => window.confirm('Atualizar no Asaas os valores marcados como "Atualizar"? Isso muda as próximas cobranças dos clientes.') &&
                run(async () => setSyncRows(await syncAsaas(true)), 'Valores atualizados no Asaas.')}
            >
              Aplicar mudanças
            </button>
          )}
        </div>
        {syncRows && (
          syncRows.length === 0 ? (
            <p className="text-xs text-ink-muted">Nenhuma empresa com cobrança ativada no Asaas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-ink-muted">
                  <tr><th className="py-1">Empresa</th><th>Colab.</th><th>No Asaas</th><th>Calculado</th><th>Situação</th></tr>
                </thead>
                <tbody>
                  {syncRows.map((r) => (
                    <tr key={r.companyId} className="border-t border-line">
                      <td className="py-1">{r.companyName}</td>
                      <td>{r.employees}</td>
                      <td>{r.currentCents === null ? '—' : formatBRL(r.currentCents)}</td>
                      <td>{formatBRL(r.expectedCents)}</td>
                      <td className="text-xs">
                        {r.error ? <span className="text-crit">Erro: {r.error}</span>
                          : r.applied ? <span className="text-ok">Atualizado</span>
                          : r.action === 'UPDATE' ? <strong>Atualizar</strong>
                          : r.action === 'OK' ? 'Já está certo'
                          : <span className="text-ink-muted">Ignorada: {r.reason}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>
    </div>
  );
};
