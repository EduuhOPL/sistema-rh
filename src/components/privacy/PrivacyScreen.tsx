import React, { useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUIStore } from '../../store/useUIStore';
import { Modal } from '../ui/Modal';
import { downloadJson } from '../../lib/downloadJson';
import { buildCompanyExport } from '../../lib/export/companyExport';
import { logAuditEvent } from '../../lib/audit/logAuditEvent';
import {
  REQUEST_TYPE_LABEL,
  RequestStatus,
  RequestType,
  PrivacyRequest,
  usePrivacyData,
} from './usePrivacyData';

const FIELD = 'w-full rounded-lg border border-line bg-app-surface px-3 py-2 text-sm text-ink focus:outline-none focus:border-accent';
const BTN = 'rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50';

const STATUS_LABEL: Record<RequestStatus, string> = {
  ABERTA: 'Aberta',
  EM_ANALISE: 'Em análise',
  ATENDIDA: 'Atendida',
  RECUSADA: 'Recusada',
};

const fmtDate = (d: string) => new Date(d).toLocaleDateString('pt-BR');

const isOverdue = (r: PrivacyRequest) =>
  (r.status === 'ABERTA' || r.status === 'EM_ANALISE') && new Date(r.dueDate) < new Date(new Date().toDateString());

export const PrivacyScreen: React.FC = () => {
  const { profile } = useAuth();
  const notify = useUIStore((s) => s.addNotification);
  const { isAdmin, requests, loading, error, employees, createRequest, resolveRequest, exportData, eraseOptionalData } =
    usePrivacyData();

  const [type, setType] = useState<RequestType>('ACESSO');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const [targetId, setTargetId] = useState('');
  const [resolving, setResolving] = useState<{ req: PrivacyRequest; status: RequestStatus } | null>(null);
  const [resolution, setResolution] = useState('');
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseConfirm, setEraseConfirm] = useState('');
  const [exportProgress, setExportProgress] = useState<string | null>(null);

  const exportCompany = async () => {
    if (!profile) return;
    setBusy(true);
    setExportProgress('Iniciando…');
    try {
      const file = await buildCompanyExport(profile.email, (done, total, current) =>
        setExportProgress(current ? `Lendo ${current} (${done + 1}/${total})…` : 'Montando o arquivo…'),
      );
      downloadJson(`gridrh-dados-da-empresa-${new Date().toISOString().slice(0, 10)}.json`, file);
      const rows = Object.values(file.totais).reduce((a, c) => a + c, 0);
      await logAuditEvent({
        actorId: profile.id,
        actorEmail: profile.email,
        actionType: 'EXPORT',
        targetResource: 'Dados da empresa (exportação completa)',
        details: `${rows} registros em ${Object.keys(file.totais).length} grupos; ${file.falhas.length} falha(s).`,
      });
      notify(file.falhas.length
        ? { type: 'warning', message: `Exportação concluída com ${file.falhas.length} grupo(s) com erro — veja "falhas" no arquivo.` }
        : { type: 'success', message: 'Exportação concluída.' });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível exportar os dados.' });
    } finally {
      setExportProgress(null);
      setBusy(false);
    }
  };

  const target = employees.find((e) => e.id === targetId);

  const run = async (action: () => Promise<void>, okMessage: string) => {
    setBusy(true);
    try {
      await action();
      notify({ type: 'success', message: okMessage });
    } catch (err: any) {
      notify({ type: 'error', message: err?.message || 'Não foi possível concluir a operação.' });
    } finally {
      setBusy(false);
    }
  };

  const downloadFor = (userId: string, label: string) =>
    run(async () => {
      const data = await exportData(userId);
      downloadJson(`dados-pessoais-${label}.json`, data);
    }, 'Exportação gerada e registrada na auditoria.');

  const submitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    run(async () => {
      await createRequest({ subjectId: profile.id, type, details: details.trim() });
      setDetails('');
    }, 'Solicitação registrada. O RH responde em até 15 dias.');
  };

  const submitResolution = () => {
    if (!resolving) return;
    run(async () => {
      await resolveRequest({ id: resolving.req.id, status: resolving.status, resolution: resolution.trim() });
      setResolving(null);
      setResolution('');
    }, 'Solicitação atualizada.');
  };

  const confirmErase = () => {
    if (!target) return;
    run(async () => {
      const result = await eraseOptionalData(target.id);
      setEraseOpen(false);
      setEraseConfirm('');
      notify({
        type: 'info',
        message: `Eliminados: ${result.documentos} documento(s), ${result.avaliacoes} avaliação(ões), ${result.pdi} meta(s) de PDI, ${result.beneficios} benefício(s).`,
      });
    }, `Dados opcionais de ${target.fullName} eliminados.`);
  };

  const myRequests = requests.filter((r) => r.subjectId === profile?.id);

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12 font-sans text-ink">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded bg-accent-soft text-accent">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold">Privacidade & Meus Dados (LGPD)</h1>
          <p className="text-sm text-ink-muted">Acesse seus dados, faça solicitações e acompanhe as respostas.</p>
        </div>
      </div>

      {error && <div className="rounded-lg bg-crit-soft p-3 text-sm text-crit">{error}</div>}

      {/* ------------------------------------------------------------- MEUS DADOS */}
      <section className="space-y-4 rounded-xl border border-line bg-app-surface p-5">
        <h2 className="text-sm font-bold">Meus dados</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={busy || !profile}
            onClick={() => profile && downloadFor(profile.id, 'meus')}
            className={`${BTN} flex items-center gap-2 bg-accent text-white`}
          >
            <Download className="h-3.5 w-3.5" /> Baixar meus dados (JSON)
          </button>
          <span className="text-xs text-ink-muted">Cadastro, documentos, ponto, folha, férias, benefícios e mais. Cada download é registrado.</span>
        </div>

        <form onSubmit={submitRequest} className="space-y-3 border-t border-line pt-4">
          <h3 className="text-xs font-bold uppercase text-ink-muted">Fazer uma solicitação ao RH</h3>
          <select value={type} onChange={(e) => setType(e.target.value as RequestType)} className={FIELD}>
            {(Object.keys(REQUEST_TYPE_LABEL) as RequestType[]).map((t) => (
              <option key={t} value={t}>{REQUEST_TYPE_LABEL[t]}</option>
            ))}
          </select>
          <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Descreva o que você precisa (opcional)" className={FIELD} />
          <button type="submit" disabled={busy} className={`${BTN} bg-accent text-white`}>Enviar solicitação</button>
        </form>

        <div className="space-y-2 border-t border-line pt-4">
          <h3 className="text-xs font-bold uppercase text-ink-muted">Minhas solicitações</h3>
          {loading ? (
            <p className="text-sm text-ink-muted">Carregando…</p>
          ) : myRequests.length === 0 ? (
            <p className="text-sm text-ink-muted">Você ainda não fez nenhuma solicitação.</p>
          ) : (
            <ul className="space-y-2">
              {myRequests.map((r) => (
                <li key={r.id} className="rounded-lg border border-line p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium">{REQUEST_TYPE_LABEL[r.type]}</span>
                    <span className="text-xs text-ink-muted">{STATUS_LABEL[r.status]} · prazo {fmtDate(r.dueDate)}</span>
                  </div>
                  {r.details && <p className="mt-1 text-ink-muted">{r.details}</p>}
                  {r.resolution && <p className="mt-1"><strong>Resposta do RH:</strong> {r.resolution}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------- ADMIN RH */}
      {isAdmin && (
        <>
          <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
            <h2 className="text-sm font-bold">Solicitações dos titulares (RH)</h2>
            {requests.length === 0 ? (
              <p className="text-sm text-ink-muted">Nenhuma solicitação registrada.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-ink-muted">
                    <tr><th className="py-2">Titular</th><th>Tipo</th><th>Prazo</th><th>Status</th><th /></tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id} className="border-t border-line align-top">
                        <td className="py-2 pr-3">{r.subjectName}{r.details && <div className="text-xs text-ink-muted">{r.details}</div>}</td>
                        <td className="pr-3">{REQUEST_TYPE_LABEL[r.type]}</td>
                        <td className={`pr-3 ${isOverdue(r) ? 'font-bold text-crit' : ''}`}>{fmtDate(r.dueDate)}{isOverdue(r) && ' (vencido)'}</td>
                        <td className="pr-3">{STATUS_LABEL[r.status]}</td>
                        <td className="space-x-1 whitespace-nowrap py-2 text-right">
                          <button disabled={busy} onClick={() => downloadFor(r.subjectId, r.subjectName.replace(/\s+/g, '-').toLowerCase())} className={`${BTN} border border-line`}>Exportar dados</button>
                          {(r.status === 'ABERTA' || r.status === 'EM_ANALISE') && (
                            <>
                              <button disabled={busy} onClick={() => setResolving({ req: r, status: 'ATENDIDA' })} className={`${BTN} bg-accent text-white`}>Atender</button>
                              <button disabled={busy} onClick={() => setResolving({ req: r, status: 'RECUSADA' })} className={`${BTN} border border-line`}>Recusar</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
            <h2 className="text-sm font-bold">Ações por colaborador</h2>
            <select value={targetId} onChange={(e) => setTargetId(e.target.value)} className={FIELD}>
              <option value="">Selecione um colaborador…</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.fullName}{e.isActive ? '' : ' (desligado)'}</option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy || !target} onClick={() => target && downloadFor(target.id, target.fullName.replace(/\s+/g, '-').toLowerCase())} className={`${BTN} border border-line`}>
                Exportar dados do colaborador
              </button>
              <button disabled={busy || !target || target.isActive} onClick={() => setEraseOpen(true)} className={`${BTN} bg-crit text-white`}>
                Eliminar dados opcionais (ex-colaborador)
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              A eliminação vale só para colaborador desligado e apaga documentos, avaliações, metas de PDI, benefícios, treinamentos,
              feedbacks, dispositivos e PIN. Cadastro básico, ponto, folha e férias permanecem por obrigação legal; confirme os
              prazos de guarda com o seu jurídico. A operação é irreversível e fica registrada na auditoria.
            </p>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-app-surface p-5">
            <h2 className="text-sm font-bold">Exportar todos os dados da empresa</h2>
            <p className="text-xs text-ink-muted">
              Gera um único arquivo JSON com colaboradores, ponto, folha, férias, avaliações, benefícios, treinamentos, vagas, documentos
              (com links de download válidos por 7 dias), trilha de auditoria e demais registros da empresa. O arquivo contém dados
              pessoais e sensíveis: guarde em local seguro. A exportação fica registrada na auditoria.
            </p>
            <button disabled={busy} onClick={exportCompany} className={`${BTN} bg-accent text-white`}>
              {exportProgress ?? 'Exportar dados da empresa'}
            </button>
          </section>
        </>
      )}

      {/* modal: atender/recusar */}
      <Modal
        isOpen={!!resolving}
        onClose={() => setResolving(null)}
        title={resolving?.status === 'ATENDIDA' ? 'Atender solicitação' : 'Recusar solicitação'}
      >
        <div className="space-y-3">
          <p className="text-sm text-ink-muted">
            {resolving?.req.subjectName} · {resolving && REQUEST_TYPE_LABEL[resolving.req.type]}
          </p>
          <textarea rows={4} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Resposta ao titular (obrigatória)" className={FIELD} />
          <div className="flex justify-end gap-2">
            <button onClick={() => setResolving(null)} className={`${BTN} border border-line`}>Cancelar</button>
            <button disabled={busy || !resolution.trim()} onClick={submitResolution} className={`${BTN} bg-accent text-white`}>Confirmar</button>
          </div>
        </div>
      </Modal>

      {/* modal: eliminar */}
      <Modal isOpen={eraseOpen} onClose={() => setEraseOpen(false)} title="Eliminar dados opcionais">
        <div className="space-y-3">
          <p className="text-sm">
            Você vai eliminar de forma <strong>irreversível</strong> os dados opcionais de <strong>{target?.fullName}</strong>.
            Digite <strong>ELIMINAR</strong> para confirmar.
          </p>
          <input value={eraseConfirm} onChange={(e) => setEraseConfirm(e.target.value)} className={FIELD} placeholder="ELIMINAR" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setEraseOpen(false)} className={`${BTN} border border-line`}>Cancelar</button>
            <button disabled={busy || eraseConfirm !== 'ELIMINAR'} onClick={confirmErase} className={`${BTN} bg-crit text-white`}>Eliminar definitivamente</button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
