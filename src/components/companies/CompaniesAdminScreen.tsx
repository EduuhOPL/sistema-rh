import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUIStore } from '../../store/useUIStore';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import { maskCnpj } from '../../lib/validation/cnpj';
import { validateCNPJ } from '../../lib/validation/validators';
import { formatBRL } from '../../lib/billing/pricing';
import { STATUS_LABEL, SubscriptionState } from '../billing/useBillingData';
import { CompanyRow, useCompaniesAdmin } from './useCompaniesAdmin';

const FIELD = 'w-full rounded-lg border border-line bg-app-surface px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent';
const BTN = 'rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-50';
const PAGE_SIZE = 20;

const EMPTY_NEW = { razaoSocial: '', nomeFantasia: '', cnpj: '', adminEmail: '', adminFullName: '', adminCargo: 'Administrador de RH' };

const fmtDate = (d: string) => new Date(d).toLocaleDateString('pt-BR');

/** Aba EMPRESAS (so o dono da plataforma): lista, cria e edita empresas clientes. */
export const CompaniesAdminScreen: React.FC = () => {
  const navigate = useNavigate();
  const { switchCompany } = useAuth();
  const notify = useUIStore((s) => s.addNotification);
  const { companies, loading, error, createCompany, updateCompany, accessLink, eraseCompany } = useCompaniesAdmin();
  const [erasing, setErasing] = useState<CompanyRow | null>(null);
  const [eraseCnpj, setEraseCnpj] = useState('');

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_NEW);
  const [editing, setEditing] = useState<CompanyRow | null>(null);
  const [edit, setEdit] = useState({ razaoSocial: '', nomeFantasia: '', cnpj: '', inscricaoEstadual: '' });
  const [linkInfo, setLinkInfo] = useState<{ title: string; email?: string; link: string | null } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return companies.filter(
      (c) =>
        !q ||
        `${c.nomeFantasia} ${c.razaoSocial} ${c.adminEmail ?? ''}`.toLowerCase().includes(q) ||
        (digits.length >= 3 && c.cnpj.replace(/\D/g, '').includes(digits)),
    );
  }, [companies, search]);
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível concluir.' });
    } finally {
      setBusy(false);
    }
  };

  const submitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCNPJ(form.cnpj)) {
      notify({ type: 'error', message: 'CNPJ inválido. Confira os números.' });
      return;
    }
    run(async () => {
      const result = await createCompany({
        ...form,
        razaoSocial: form.razaoSocial.trim(),
        nomeFantasia: form.nomeFantasia.trim(),
        adminEmail: form.adminEmail.trim(),
        adminFullName: form.adminFullName.trim(),
      });
      setCreateOpen(false);
      setLinkInfo({ title: `Empresa "${form.nomeFantasia.trim()}" criada`, email: form.adminEmail.trim(), link: result.access_link });
      setForm(EMPTY_NEW);
      notify({ type: 'success', message: 'Empresa criada em teste grátis.' });
    });
  };

  const openEdit = (c: CompanyRow) => {
    setEditing(c);
    setEdit({ razaoSocial: c.razaoSocial, nomeFantasia: c.nomeFantasia, cnpj: c.cnpj, inscricaoEstadual: c.inscricaoEstadual });
  };

  const submitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!validateCNPJ(edit.cnpj)) {
      notify({ type: 'error', message: 'CNPJ inválido. Confira os números.' });
      return;
    }
    run(async () => {
      await updateCompany({ id: editing.id, ...edit });
      setEditing(null);
      notify({ type: 'success', message: 'Cadastro atualizado.' });
    });
  };

  const generateLink = (c: CompanyRow) =>
    run(async () => {
      const r = await accessLink(c.id);
      setLinkInfo({ title: `Novo link de acesso: ${c.nomeFantasia}`, email: r.email, link: r.access_link });
    });

  const enter = (c: CompanyRow) =>
    run(async () => {
      const { error: switchError } = await switchCompany(c.isHome ? null : c.id);
      if (switchError) throw new Error(switchError);
      navigate('/dashboard');
    });

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify({ type: 'success', message: 'Link copiado.' });
    } catch {
      notify({ type: 'error', message: 'Não foi possível copiar. Selecione o texto e copie manualmente.' });
    }
  };

  const setF = (k: keyof typeof EMPTY_NEW) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: k === 'cnpj' ? maskCnpj(e.target.value) : e.target.value }));
  const setE = (k: keyof typeof edit) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setEdit((f) => ({ ...f, [k]: k === 'cnpj' ? maskCnpj(e.target.value) : e.target.value }));

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12 font-sans text-ink">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Empresas</h1>
          <p className="text-sm text-ink-muted">Todas as empresas clientes da plataforma. Visível só para você.</p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent-hover">
          <Plus className="h-4 w-4" /> Nova empresa
        </button>
      </div>

      {error && <div className="rounded-lg bg-crit-soft p-3 text-sm text-crit">{error}</div>}

      <div className="relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Buscar por nome, CNPJ ou e-mail do administrador"
          className={`${FIELD} pl-9`}
        />
      </div>

      {loading ? (
        <p className="text-sm text-ink-muted">Carregando…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-ink-muted">{companies.length === 0 ? 'Nenhuma empresa cadastrada.' : 'Nenhuma empresa encontrada.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-app-surface">
          <table className="w-full text-left text-sm">
            <thead className="bg-app-raised text-xs uppercase text-ink-muted">
              <tr>
                <th className="px-4 py-3">Empresa</th><th>Administrador de RH</th><th>Colab.</th><th>Assinatura</th><th>Mensal</th><th>Criada</th><th />
              </tr>
            </thead>
            <tbody>
              {pageItems.map((c) => (
                <tr key={c.id} className="border-t border-line align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium">{c.nomeFantasia}{c.isHome && <span className="ml-2 rounded bg-accent-soft px-1.5 text-[10px] text-accent">sua empresa</span>}</div>
                    <div className="text-xs text-ink-muted">{c.razaoSocial}</div>
                    <div className="font-mono text-xs text-ink-muted">{c.cnpj}</div>
                  </td>
                  <td className="pr-3">
                    {c.adminEmail ? <>{c.adminName}<div className="text-xs text-ink-muted">{c.adminEmail}</div></> : <span className="text-xs text-crit">sem administrador</span>}
                  </td>
                  <td className="pr-3">{c.employees}</td>
                  <td className="pr-3">
                    {c.isExempt ? 'Isenta' : c.status ? STATUS_LABEL[c.status as SubscriptionState] : '—'}
                    {c.blocked && <span className="ml-1 rounded bg-crit-soft px-1.5 text-[10px] text-crit">BLOQUEADA</span>}
                  </td>
                  <td className="pr-3">{c.isExempt ? '—' : formatBRL(c.monthlyPriceCents)}</td>
                  <td className="pr-3 text-xs text-ink-muted">{fmtDate(c.createdAt)}</td>
                  <td className="space-x-1 whitespace-nowrap py-3 pr-3 text-right">
                    <button disabled={busy} onClick={() => openEdit(c)} className={`${BTN} border border-line`}>Editar</button>
                    <button disabled={busy} onClick={() => enter(c)} className={`${BTN} border border-line`}>Entrar</button>
                    {!c.isHome && <button disabled={busy} onClick={() => generateLink(c)} className={`${BTN} border border-line`}>Link de acesso</button>}
                    <button disabled={busy} onClick={() => navigate('/assinaturas')} className={`${BTN} border border-line`}>Assinatura</button>
                    {!c.isHome && c.status === 'CANCELED' && (
                      <button disabled={busy} onClick={() => { setErasing(c); setEraseCnpj(''); }} className={`${BTN} bg-crit text-white`}>Encerrar e apagar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} />

      {/* ----------------------------------------------------------- criar */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Nova empresa cliente" size="lg">
        <form onSubmit={submitCreate} className="space-y-3">
          <label className="block text-xs font-bold">Razão social
            <input required className={FIELD} value={form.razaoSocial} onChange={setF('razaoSocial')} />
          </label>
          <label className="block text-xs font-bold">Nome fantasia
            <input required className={FIELD} value={form.nomeFantasia} onChange={setF('nomeFantasia')} />
          </label>
          <label className="block text-xs font-bold">CNPJ
            <input required inputMode="numeric" className={FIELD} value={form.cnpj} onChange={setF('cnpj')} placeholder="00.000.000/0000-00" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold">Nome do administrador de RH
              <input required className={FIELD} value={form.adminFullName} onChange={setF('adminFullName')} />
            </label>
            <label className="block text-xs font-bold">Cargo
              <input className={FIELD} value={form.adminCargo} onChange={setF('adminCargo')} />
            </label>
          </div>
          <label className="block text-xs font-bold">E-mail do administrador (será o login)
            <input required type="email" className={FIELD} value={form.adminEmail} onChange={setF('adminEmail')} />
          </label>
          <p className="text-xs text-ink-muted">
            A empresa começa em <strong>teste grátis</strong>. Ao criar, você recebe um link para o administrador definir a própria senha
            (nenhuma senha é criada por você).
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={`${BTN} border border-line`}>Cancelar</button>
            <button type="submit" disabled={busy} className={`${BTN} bg-accent text-white`}>{busy ? 'Criando…' : 'Criar empresa'}</button>
          </div>
        </form>
      </Modal>

      {/* ----------------------------------------------------------- editar */}
      <Modal isOpen={!!erasing} onClose={() => setErasing(null)} title={`Apagar ${erasing?.nomeFantasia ?? ''} definitivamente`}>
        <div className="space-y-3 text-sm">
          <p className="text-ink-muted">
            Apaga <strong>todos</strong> os dados da empresa (colaboradores, ponto, folha, documentos, auditoria) e os logins dos usuários.
            <strong> Não há volta.</strong> Antes, confirme que o cliente já exportou os dados (Privacidade → Exportar dados da empresa) e que o
            prazo de guarda do contrato passou. Fica só uma lápide com nome, CNPJ e data.
          </p>
          <label className="block text-xs font-bold">Digite o CNPJ da empresa para confirmar ({erasing?.cnpj})
            <input className={FIELD} value={eraseCnpj} onChange={(e) => setEraseCnpj(e.target.value)} />
          </label>
          <div className="flex justify-end gap-2">
            <button onClick={() => setErasing(null)} className={`${BTN} border border-line`}>Cancelar</button>
            <button
              disabled={busy || eraseCnpj.replace(/\D/g, '') !== (erasing?.cnpj ?? '').replace(/\D/g, '') || !eraseCnpj}
              className={`${BTN} bg-crit text-white`}
              onClick={() => erasing && run(async () => {
                const r = await eraseCompany({ id: erasing.id, confirmCnpj: eraseCnpj });
                notify({ type: 'success', message: `Empresa apagada (${r.counts.colaboradores ?? 0} colaboradores, ${r.counts.logins ?? 0} logins, ${r.counts.arquivos ?? 0} arquivos).` });
                setErasing(null);
              })}
            >
              Apagar definitivamente
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={`Editar ${editing?.nomeFantasia ?? ''}`}>
        <form onSubmit={submitEdit} className="space-y-3">
          <label className="block text-xs font-bold">Razão social
            <input required className={FIELD} value={edit.razaoSocial} onChange={setE('razaoSocial')} />
          </label>
          <label className="block text-xs font-bold">Nome fantasia
            <input required className={FIELD} value={edit.nomeFantasia} onChange={setE('nomeFantasia')} />
          </label>
          <label className="block text-xs font-bold">CNPJ
            <input required inputMode="numeric" className={FIELD} value={edit.cnpj} onChange={setE('cnpj')} />
          </label>
          <label className="block text-xs font-bold">Inscrição estadual (opcional)
            <input className={FIELD} value={edit.inscricaoEstadual} onChange={setE('inscricaoEstadual')} />
          </label>
          <p className="text-xs text-ink-muted">A alteração fica registrada na auditoria da empresa como ação de suporte da plataforma.</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className={`${BTN} border border-line`}>Cancelar</button>
            <button type="submit" disabled={busy} className={`${BTN} bg-accent text-white`}>{busy ? 'Salvando…' : 'Salvar'}</button>
          </div>
        </form>
      </Modal>

      {/* ----------------------------------------------------------- link de acesso */}
      <Modal isOpen={!!linkInfo} onClose={() => setLinkInfo(null)} title={linkInfo?.title ?? ''}>
        <div className="space-y-3 text-sm">
          {linkInfo?.link ? (
            <>
              <p>
                Envie este link ao administrador{linkInfo.email ? <> (<strong>{linkInfo.email}</strong>)</> : null}. Ele abre a tela para
                <strong> definir a senha</strong> e já entra no sistema.
              </p>
              <textarea readOnly rows={4} value={linkInfo.link} className={`${FIELD} font-mono text-xs`} onFocus={(e) => e.currentTarget.select()} />
              <p className="text-xs text-ink-muted">
                O link é de uso único e <strong>expira</strong> (por padrão em 1 hora). Se vencer, use "Link de acesso" na lista para gerar outro.
                Ele só aparece agora: não fica guardado.
              </p>
              <div className="flex justify-end gap-2">
                <button onClick={() => copy(linkInfo.link!)} className={`${BTN} bg-accent text-white`}>Copiar link</button>
                <button onClick={() => setLinkInfo(null)} className={`${BTN} border border-line`}>Fechar</button>
              </div>
            </>
          ) : (
            <p className="text-crit">A empresa foi criada, mas não foi possível gerar o link. Use "Link de acesso" na lista.</p>
          )}
        </div>
      </Modal>
    </div>
  );
};
