import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { annualPriceCents, computeMonthlyPriceCents, formatBRL } from '../../lib/billing/pricing';
import { daysUntil } from '../../lib/billing/subscriptionState';
import { useState } from 'react';
import { useCreateTicket } from '../support/useSupport';
import { useUIStore } from '../../store/useUIStore';
import { STATUS_LABEL, SubscriptionState, useBillingInvoices, useBillingSettings } from './useBillingData';

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—');

/** "Minha assinatura": estado, uso e faturas da propria empresa (RH_ADMIN). */
export const SubscriptionScreen: React.FC = () => {
  const { subscription } = useAuth();
  const notify = useUIStore((st) => st.addNotification);
  const createTicket = useCreateTicket();
  const [cancelSent, setCancelSent] = useState(false);
  const { data: settings } = useBillingSettings();
  const { data: invoices = [], error: invoicesError } = useBillingInvoices();

  if (!subscription) return <p className="text-sm text-ink-muted">Carregando…</p>;

  const status = subscription.status as SubscriptionState | 'NONE';
  const monthly = subscription.monthly_price_cents ?? 0;
  const trialDays = daysUntil(subscription.trial_ends_at);
  const graceDays = daysUntil(subscription.grace_until);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12 font-sans text-ink">
      <div>
        <h1 className="text-xl font-bold">Minha assinatura</h1>
        <p className="text-sm text-ink-muted">Plano, uso e cobranças da sua empresa.</p>
      </div>

      <section className="grid gap-4 rounded-xl border border-line bg-app-surface p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-bold uppercase text-ink-muted">Situação</p>
          <p className="text-lg font-bold">{subscription.exempt ? 'Isenta' : status === 'NONE' ? '—' : STATUS_LABEL[status as SubscriptionState]}</p>
          {!subscription.exempt && status === 'TRIAL' && trialDays !== null && (
            <p className="text-xs text-ink-muted">
              {trialDays >= 0 ? `Teste grátis termina em ${trialDays} dia(s) (${fmtDate(subscription.trial_ends_at)})` : 'Teste grátis encerrado'}
            </p>
          )}
          {!subscription.exempt && status === 'PAST_DUE' && graceDays !== null && (
            <p className="text-xs text-crit">Pagamento em atraso. Acesso bloqueado em {Math.max(graceDays, 0)} dia(s).</p>
          )}
        </div>
        <div>
          <p className="text-xs font-bold uppercase text-ink-muted">Colaboradores ativos</p>
          <p className="text-lg font-bold">{subscription.employees}</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase text-ink-muted">Mensalidade estimada</p>
          <p className="text-lg font-bold">{subscription.exempt ? '—' : formatBRL(monthly)}</p>
          {settings && !subscription.exempt && (
            <p className="text-xs text-ink-muted">
              Anual: {formatBRL(annualPriceCents(monthly, settings.annual_months_free))} ({settings.annual_months_free} meses grátis)
            </p>
          )}
        </div>
      </section>

      {settings && !settings.is_configured && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          Os valores de cobrança ainda estão sendo definidos e podem mudar antes da primeira fatura.
        </p>
      )}

      {settings && (
        <section className="space-y-2 rounded-xl border border-line bg-app-surface p-5">
          <h2 className="text-sm font-bold">Como é calculado</h2>
          <p className="text-sm text-ink-muted">
            Mínimo de {formatBRL(settings.min_price_cents)} por mês, que inclui até {settings.min_included_employees} colaboradores ativos.
            Acima disso, cobra-se por colaborador ativo:
          </p>
          <ul className="text-sm">
            {settings.tiers.map((t) => (
              <li key={t.from}>
                {t.to === null ? `A partir do ${t.from}º` : `Do ${t.from}º ao ${t.to}º`}: {formatBRL(t.price_cents)} por colaborador
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-muted">Simulação: {[25, 60, 150].map((n) => `${n} colab. = ${formatBRL(computeMonthlyPriceCents(n, settings))}`).join(' · ')}</p>
        </section>
      )}

      <section className="space-y-2 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Cobranças</h2>
        {invoicesError ? (
          <p className="text-sm text-crit">Não foi possível carregar as cobranças.</p>
        ) : invoices.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma cobrança emitida ainda.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-ink-muted">
              <tr><th className="py-1">Vencimento</th><th>Valor</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id} className="border-t border-line">
                  <td className="py-1">{fmtDate(i.dueDate)}</td>
                  <td>{formatBRL(i.amountCents)}</td>
                  <td>{i.status}</td>
                  <td className="text-right">{i.invoiceUrl && <a className="text-accent underline" href={i.invoiceUrl} target="_blank" rel="noreferrer">Abrir</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="space-y-2 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Cancelamento</h2>
        <p className="text-sm text-ink-muted">
          Para cancelar, envie o pedido abaixo: ele abre um chamado no suporte, com aviso prévio conforme o contrato. Antes de encerrar,
          exporte seus dados em Governança → Privacidade → <strong>Exportar dados da empresa</strong>.
        </p>
        <button
          disabled={cancelSent || createTicket.isPending}
          className="rounded-lg border border-line px-3 py-2 text-xs font-bold disabled:opacity-50"
          onClick={async () => {
            if (!window.confirm('Enviar o pedido de cancelamento da assinatura?')) return;
            try {
              await createTicket.mutateAsync({ category: 'CANCELAMENTO', subject: 'Pedido de cancelamento da assinatura', message: 'Solicito o cancelamento da assinatura. Já exportei (ou vou exportar) os dados da empresa.' });
              setCancelSent(true);
              notify({ type: 'success', message: 'Pedido de cancelamento enviado. Acompanhe em Suporte.' });
            } catch (err: any) {
              notify({ type: 'error', message: err?.message || 'Não foi possível enviar o pedido.' });
            }
          }}
        >
          {cancelSent ? 'Pedido enviado' : 'Solicitar cancelamento'}
        </button>
      </section>
    </div>
  );
};
