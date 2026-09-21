import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { Modal } from './ui/Modal';
import { Pagination } from './ui/Pagination';
import { logAuditEvent } from '../lib/audit/logAuditEvent';
import { FeedbackCategory, useEmployeeFile, useEmployeeList } from './employees/useEmployeeManagementData';

const CATEGORY_LABEL: Record<FeedbackCategory, string> = {
  POSITIVO: 'Positivo',
  DESENVOLVIMENTO: 'Desenvolvimento',
  ATENCAO: 'Ponto de atenção',
  GERAL: 'Geral',
};

const INPUT_CLASS = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

const PAGE_SIZE = 25;

const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—');

const EmployeeFileModal: React.FC<{ employeeId: string; name: string; onClose: () => void }> = ({ employeeId, name, onClose }) => {
  const { profile } = useAuth();
  const notify = useUIStore((s) => s.addNotification);
  const { file, loading, error, addFeedback, removeFeedback } = useEmployeeFile(employeeId);
  const [category, setCategory] = useState<FeedbackCategory>('GERAL');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      logAuditEvent({
        actorId: profile.id,
        actorEmail: profile.email,
        actionType: 'VIEW',
        targetResource: `Ficha do colaborador ${name}`,
        details: 'Consulta à ficha individual (feedbacks, avaliações, PDI).',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addFeedback({ category, content: content.trim() });
      setContent('');
      notify({ type: 'success', message: 'Feedback registrado.' });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível registrar o feedback.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    try {
      await removeFeedback(id);
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível excluir o feedback.' });
    }
  };

  return (
    <Modal isOpen onClose={onClose} title={`Ficha de ${name}`} size="lg">
      {error && <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {loading && <p className="text-sm text-slate-500">Carregando…</p>}
      {file && (
        <div className="space-y-6">
          <section>
            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
              Feedbacks de gestão
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                <Lock size={11} /> visível apenas para gestão/RH
              </span>
            </h4>
            <form onSubmit={submit} className="mb-3 space-y-2">
              <select value={category} onChange={(e) => setCategory(e.target.value as FeedbackCategory)} className={INPUT_CLASS}>
                {(Object.keys(CATEGORY_LABEL) as FeedbackCategory[]).map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
                ))}
              </select>
              <textarea required rows={3} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Registre um feedback ou anotação sobre este colaborador…" className={INPUT_CLASS} />
              <button type="submit" disabled={saving || !content.trim()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
                {saving ? 'Salvando…' : 'Registrar feedback'}
              </button>
            </form>
            {file.feedbacks.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhum feedback registrado ainda.</p>
            ) : (
              <ul className="space-y-2">
                {file.feedbacks.map((f) => (
                  <li key={f.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                      <span>{CATEGORY_LABEL[f.category]} · {f.authorName} · {new Date(f.createdAt).toLocaleString('pt-BR')}</span>
                      {(f.authorId === profile?.id || profile?.role === 'RH_ADMIN') && (
                        <button onClick={() => remove(f.id)} aria-label="Excluir feedback" className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-slate-800">{f.content}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h4 className="mb-2 text-sm font-semibold text-slate-800">Avaliações recebidas</h4>
            {file.evaluations.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma avaliação registrada.</p>
            ) : (
              <ul className="space-y-2">
                {file.evaluations.map((ev) => (
                  <li key={ev.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <div className="font-medium text-slate-800">{ev.cycleName} · {fmtDate(ev.createdAt)}</div>
                    <div className="text-slate-600">Desempenho {ev.performance} · Potencial {ev.potential} · por {ev.evaluatorName}</div>
                    {ev.comments && <p className="mt-1 text-slate-700">{ev.comments}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h4 className="mb-2 text-sm font-semibold text-slate-800">Metas do PDI</h4>
            {file.goals.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma meta cadastrada.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {file.goals.map((g) => (
                  <li key={g.id} className="flex justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <span className="text-slate-800">{g.title}</span>
                    <span className="text-slate-500">{g.status} · até {fmtDate(g.dueDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
};

export const EmployeeManagementScreen: React.FC = () => {
  const { data: employees = [], isLoading, error } = useEmployeeList();
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
  const [page, setPage] = useState(0);

  const departments = useMemo(() => [...new Set(employees.map((e) => e.departamento).filter(Boolean))].sort(), [employees]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter(
      (e) => (!dept || e.departamento === dept) && (!q || `${e.fullName} ${e.cargo} ${e.email}`.toLowerCase().includes(q)),
    );
  }, [employees, search, dept]);

  // volta para a primeira pagina quando o filtro muda
  useEffect(() => setPage(0), [search, dept]);
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Colaboradores</h2>
        <p className="text-sm text-slate-500">Visão geral da equipe, ficha individual e feedbacks de gestão.</p>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{(error as Error).message}</div>}

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, cargo ou e-mail" className={`${INPUT_CLASS} pl-9`} />
        </div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={`${INPUT_CLASS} w-56`}>
          <option value="">Todos os departamentos</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Carregando…</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-slate-500">{employees.length === 0 ? 'Nenhum colaborador ativo cadastrado.' : 'Nenhum colaborador encontrado com esses filtros.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Cargo</th><th className="px-4 py-3">Departamento</th><th className="px-4 py-3">Gestor</th><th className="px-4 py-3">Admissão</th><th className="px-4 py-3" /></tr>
            </thead>
            <tbody>
              {pageItems.map((e) => (
                <tr key={e.id} className="border-t border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">{e.fullName}<div className="text-xs font-normal text-slate-500">{e.email}</div></td>
                  <td className="px-4 py-3">{e.cargo || '—'}</td>
                  <td className="px-4 py-3">{e.departamento || '—'}</td>
                  <td className="px-4 py-3">{e.gestorName ?? '—'}</td>
                  <td className="px-4 py-3">{fmtDate(e.admissionDate)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelected({ id: e.id, name: e.fullName })} className="rounded-lg border border-indigo-200 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50">Abrir ficha</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} />

      {selected && <EmployeeFileModal employeeId={selected.id} name={selected.name} onClose={() => setSelected(null)} />}
    </div>
  );
};
