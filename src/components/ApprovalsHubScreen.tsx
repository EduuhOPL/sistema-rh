import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

// ==============================================================================
// TIPOS E INTERFACES (Conectados à Tabela 'time_adjustments')
// ==============================================================================

export type AdjustmentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type AdjustmentType =
  | 'ESQUECIMENTO_PONTO'
  | 'ATESTADO_MEDICO'
  | 'SOLICITACAO_FOLGA'
  | 'ERRO_SISTEMA'
  | 'OUTROS';

export interface AdjustmentItem {
  id: string;
  user_id: string;
  userName: string;
  userAvatar: string;
  userCargo: string;
  userDepartamento: string;
  target_date: string;       // YYYY-MM-DD
  target_time?: string | null;// HH:mm
  adjustment_type: AdjustmentType;
  justificativa: string;
  comprovante_url?: string | null;
  status: AdjustmentStatus;
  created_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_comment?: string | null;
}

const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, { label: string; color: string }> = {
  ESQUECIMENTO_PONTO: { label: 'Esquecimento de Ponto', color: 'bg-amber-500/10 text-amber-400 border-amber-500/30' },
  ATESTADO_MEDICO: { label: 'Atestado Médico', color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' },
  SOLICITACAO_FOLGA: { label: 'Solicitação de Folga', color: 'bg-blue-500/10 text-blue-400 border-blue-500/30' },
  ERRO_SISTEMA: { label: 'Erro no Sistema / App', color: 'bg-purple-500/10 text-purple-400 border-purple-500/30' },
  OUTROS: { label: 'Outros Motivos', color: 'bg-slate-500/10 text-slate-400 border-slate-500/30' },
};

const STATUS_CONFIG: Record<AdjustmentStatus, { label: string; bg: string; text: string; dot: string }> = {
  PENDING: { label: 'Pendente', bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-400', dot: 'bg-amber-500' },
  APPROVED: { label: 'Aprovado', bg: 'bg-emerald-500/10 border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-500' },
  REJECTED: { label: 'Recusado', bg: 'bg-rose-500/10 border-rose-500/30', text: 'text-rose-400', dot: 'bg-rose-500' },
};

export const ApprovalsHubScreen: React.FC = () => {
  const { profile } = useAuth();

  // ----------------------------------------------------------------------------
  // ESTADOS DA TELA
  // ----------------------------------------------------------------------------
  const [adjustments, setAdjustments] = useState<AdjustmentItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('PENDING'); // Padrão pendentes
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Estado para Modal de Recusa
  const [rejectingItem, setRejectingItem] = useState<AdjustmentItem | null>(null);
  const [rejectComment, setRejectComment] = useState<string>('');
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);

  // Estado para Modal de Visualização de Anexo
  const [viewingDocUrl, setViewingDocUrl] = useState<string | null>(null);

  // Toast Feedback
  const [toast, setToast] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  // ----------------------------------------------------------------------------
  // 1. LISTAR EM TEMPO REAL AS SOLICITAÇÕES PENDENTES NO SUPABASE
  // ----------------------------------------------------------------------------
  const fetchAdjustments = useCallback(async () => {
    setIsLoading(true);

    if (isSupabaseConfigured) {
      try {
        // Query com Join em profiles
        const { data, error } = await supabase
          .from('time_adjustments')
          .select(`
            *,
            profiles:user_id (
              full_name,
              cargo,
              departamento
            )
          `)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Erro ao buscar time_adjustments:', error);
        } else if (data) {
          const mapped: AdjustmentItem[] = data.map((item: any) => ({
            id: item.id,
            user_id: item.user_id,
            userName: item.profiles?.full_name || 'Colaborador',
            userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
            userCargo: item.profiles?.cargo || 'Colaborador',
            userDepartamento: item.profiles?.departamento || 'Geral',
            target_date: item.target_date,
            target_time: item.target_time,
            adjustment_type: item.adjustment_type,
            justificativa: item.justificativa,
            comprovante_url: item.comprovante_url,
            status: item.status,
            created_at: item.created_at,
            reviewed_by: item.reviewed_by,
            reviewed_at: item.reviewed_at,
            review_comment: item.review_comment,
          }));

          setAdjustments(mapped);
        }
      } catch (err) {
        console.error('Erro na requisição Supabase:', err);
      }
    } else {
      // Fallback Local Storage
      const allAdj: AdjustmentItem[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('time_adjustments_')) {
          const saved = JSON.parse(localStorage.getItem(key) || '[]');
          saved.forEach((item: any) => {
            allAdj.push({
              id: item.id || `adj-${Date.now()}`,
              user_id: item.user_id,
              userName: 'Carlos Eduardo Santos',
              userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
              userCargo: 'Desenvolvedor Frontend',
              userDepartamento: 'Engenharia de Software',
              target_date: item.target_date,
              target_time: item.target_time,
              adjustment_type: item.adjustment_type,
              justificativa: item.justificativa,
              comprovante_url: item.comprovante_url,
              status: item.status || 'PENDING',
              created_at: new Date().toISOString(),
            });
          });
        }
      }

      if (allAdj.length === 0) {
        // Mock inicial para visualização imediata se vazio
        setAdjustments([
          {
            id: 'adj-mock-1',
            user_id: 'usr-101',
            userName: 'Mariana Oliveira',
            userAvatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
            userCargo: 'Analista de RH Pleno',
            userDepartamento: 'Recursos Humanos',
            target_date: '2026-08-10',
            target_time: '17:00',
            adjustment_type: 'ATESTADO_MEDICO',
            justificativa: 'Consulta médica no período da tarde. Segue anexo a declaração de comparecimento.',
            comprovante_url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
            status: 'PENDING',
            created_at: new Date().toISOString(),
          },
        ]);
      } else {
        setAdjustments(allAdj);
      }
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchAdjustments();
  }, [fetchAdjustments]);

  // ----------------------------------------------------------------------------
  // 2. AÇÃO DE APROVAR SOLICITAÇÃO (STATUS: 'APPROVED' + REGISTRO DE PONTO)
  // ----------------------------------------------------------------------------
  const handleApprove = async (item: AdjustmentItem) => {
    if (!profile) return;
    setIsActionLoading(true);

    try {
      const nowISO = new Date().toISOString();

      if (isSupabaseConfigured) {
        // Step A: Atualiza status na tabela 'time_adjustments'
        const { error: updateError } = await supabase
          .from('time_adjustments')
          .update({
            status: 'APPROVED',
            reviewed_by: profile.id,
            reviewed_at: nowISO,
          })
          .eq('id', item.id);

        if (updateError) throw new Error(updateError.message);

        // Step B: Se houver horário pretendido, insere marcação no espelho de ponto ('time_logs')
        if (item.target_time) {
          const timestampAdjusted = `${item.target_date}T${item.target_time}:00Z`;
          await supabase.from('time_logs').insert([
            {
              user_id: item.user_id,
              timestamp: timestampAdjusted,
              type: 'ENTRADA', // Tipo ajustado
              device_info: `Ajuste aprovado por gestor ID: ${profile.id}`,
            },
          ]);
        }
      } else {
        // Atualização em ambiente mock local
        setAdjustments((prev) =>
          prev.map((adj) =>
            adj.id === item.id
              ? { ...adj, status: 'APPROVED', reviewed_by: profile.fullName, reviewed_at: nowISO }
              : adj
          )
        );
      }

      showToast('success', `Solicitação de ${item.userName} APROVADA com sucesso!`);
      await fetchAdjustments();
    } catch (err: any) {
      showToast('info', `Erro ao aprovar: ${err.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  // ----------------------------------------------------------------------------
  // 3. AÇÃO DE RECUSAR SOLICITAÇÃO (STATUS: 'REJECTED' + PARECER)
  // ----------------------------------------------------------------------------
  const handleConfirmReject = async () => {
    if (!rejectingItem || !profile) return;
    setIsActionLoading(true);

    try {
      const nowISO = new Date().toISOString();
      const commentText = rejectComment || 'Solicitação recusada pelo gestor.';

      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('time_adjustments')
          .update({
            status: 'REJECTED',
            reviewed_by: profile.id,
            reviewed_at: nowISO,
            review_comment: commentText,
          })
          .eq('id', rejectingItem.id);

        if (error) throw new Error(error.message);
      } else {
        setAdjustments((prev) =>
          prev.map((adj) =>
            adj.id === rejectingItem.id
              ? {
                  ...adj,
                  status: 'REJECTED',
                  reviewed_by: profile.fullName,
                  reviewed_at: nowISO,
                  review_comment: commentText,
                }
              : adj
          )
        );
      }

      showToast('info', `Solicitação de ${rejectingItem.userName} foi RECUSADA.`);
      setRejectingItem(null);
      setRejectComment('');
      await fetchAdjustments();
    } catch (err: any) {
      showToast('info', `Erro ao recusar: ${err.message}`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const showToast = (type: 'success' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // ----------------------------------------------------------------------------
  // FILTRAGEM
  // ----------------------------------------------------------------------------
  const filteredAdjustments = useMemo(() => {
    return adjustments.filter((item) => {
      const matchesSearch =
        item.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.userDepartamento.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.userCargo.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || item.adjustment_type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [adjustments, searchQuery, statusFilter, typeFilter]);

  const metrics = useMemo(() => {
    const pending = adjustments.filter((a) => a.status === 'PENDING').length;
    const approved = adjustments.filter((a) => a.status === 'APPROVED').length;
    const rejected = adjustments.filter((a) => a.status === 'REJECTED').length;
    return { pending, approved, rejected, total: adjustments.length };
  }, [adjustments]);

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-7xl w-full mx-auto space-y-6">

        {/* HEADER & CARDS DE MÉTRICAS */}
        <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#20a8d8] rounded border border-blue-100">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
              Central de Aprovações de Ponto
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Gestão de pendências e ajustes de jornada com atualização em tempo real.
            </p>
          </div>

          {/* Cards Rápidos de Filtro por Status */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => setStatusFilter('PENDING')}
              className={`flex-1 md:flex-none px-4 py-2 rounded border text-left transition-all ${
                statusFilter === 'PENDING'
                  ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-300'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] font-bold uppercase text-amber-700 tracking-wider block">Pendentes</span>
              <span className="text-lg font-bold text-slate-800 font-mono">{metrics.pending}</span>
            </button>

            <button
              onClick={() => setStatusFilter('APPROVED')}
              className={`flex-1 md:flex-none px-4 py-2 rounded border text-left transition-all ${
                statusFilter === 'APPROVED'
                  ? 'bg-emerald-50 border-emerald-300 ring-1 ring-emerald-300'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] font-bold uppercase text-emerald-700 tracking-wider block">Aprovadas</span>
              <span className="text-lg font-bold text-slate-800 font-mono">{metrics.approved}</span>
            </button>

            <button
              onClick={() => setStatusFilter('REJECTED')}
              className={`flex-1 md:flex-none px-4 py-2 rounded border text-left transition-all ${
                statusFilter === 'REJECTED'
                  ? 'bg-red-50 border-red-300 ring-1 ring-red-300'
                  : 'bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span className="text-[10px] font-bold uppercase text-red-700 tracking-wider block">Recusadas</span>
              <span className="text-lg font-bold text-slate-800 font-mono">{metrics.rejected}</span>
            </button>
          </div>
        </header>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div className={`p-4 rounded border flex items-center justify-between text-xs font-bold shadow-sm ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
            <span>{toast.text}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        )}

        {/* BARRA DE FILTROS E BUSCA */}
        <div className="bg-white border border-slate-200 p-4 rounded shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <input
            type="text"
            placeholder="Buscar por colaborador..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full md:w-80 bg-white border border-slate-300 rounded px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
          />

          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-300 text-xs text-slate-700 rounded px-3 py-2 focus:outline-none"
            >
              <option value="PENDING">Status: Pendentes</option>
              <option value="APPROVED">Status: Aprovadas</option>
              <option value="REJECTED">Status: Recusadas</option>
              <option value="ALL">Status: Todos</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-white border border-slate-300 text-xs text-slate-700 rounded px-3 py-2 focus:outline-none"
            >
              <option value="ALL">Todos os Tipos</option>
              <option value="ATESTADO_MEDICO">Atestado Médico</option>
              <option value="ESQUECIMENTO_PONTO">Esquecimento de Ponto</option>
              <option value="SOLICITACAO_FOLGA">Solicitação de Folga</option>
              <option value="ERRO_SISTEMA">Erro de Sistema</option>
            </select>
          </div>
        </div>

        {/* LISTA DE SOLICITAÇÕES */}
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded py-12 text-center text-slate-500 text-xs font-medium">
            Carregando solicitações do banco de dados...
          </div>
        ) : filteredAdjustments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded py-16 px-4 text-center">
            <p className="text-xs font-medium text-slate-500">Nenhuma solicitação encontrada para este filtro.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAdjustments.map((item) => {
              const statusCfg = STATUS_CONFIG[item.status];
              const typeCfg = ADJUSTMENT_TYPE_LABELS[item.adjustment_type] || ADJUSTMENT_TYPE_LABELS.OUTROS;

              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded p-5 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4 min-w-[240px]">
                    <img src={item.userAvatar} alt={item.userName} className="w-11 h-11 rounded-full object-cover border border-slate-300" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">{item.userName}</h3>
                      <p className="text-xs text-slate-500">{item.userCargo}</p>
                      <span className="inline-block mt-0.5 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {item.userDepartamento}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 border-t lg:border-t-0 lg:border-l border-slate-100 pt-4 lg:pt-0 lg:pl-6 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-200">
                        {typeCfg.label}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                        {item.target_date} {item.target_time ? `às ${item.target_time}` : ''}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-200 ml-auto">
                        {statusCfg.label}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded border border-slate-100">
                      "{item.justificativa}"
                    </p>

                    {item.comprovante_url && (
                      <button
                        onClick={() => setViewingDocUrl(item.comprovante_url!)}
                        className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                      >
                        Ver Atestado / Comprovante Anexo
                      </button>
                    )}

                    {item.review_comment && (
                      <p className="text-xs text-slate-500 italic">
                        Parecer do Gestor: "{item.review_comment}"
                      </p>
                    )}
                  </div>

                  {/* Ações Rápidas */}
                  <div className="flex items-center gap-2 border-t lg:border-t-0 pt-4 lg:pt-0 w-full lg:w-auto justify-end">
                    {item.status === 'PENDING' ? (
                      <>
                        <button
                          onClick={() => setRejectingItem(item)}
                          disabled={isActionLoading}
                          className="px-3.5 py-1.5 rounded text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-all"
                        >
                          Recusar
                        </button>
                        <button
                          onClick={() => handleApprove(item)}
                          disabled={isActionLoading}
                          className="px-4 py-1.5 rounded text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all"
                        >
                          {isActionLoading ? 'Processando...' : 'Aprovar'}
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400 font-mono italic">
                        Processado por {item.reviewed_by || 'Gestor'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* MODAL DE RECUSA */}
        {rejectingItem && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-md rounded p-6 space-y-4 text-slate-800 shadow-lg">
              <h3 className="text-base font-bold text-slate-800">Recusar Solicitação de Ponto</h3>
              <p className="text-xs text-slate-600">
                Recusando solicitação de <strong className="text-slate-800">{rejectingItem.userName}</strong> ({rejectingItem.target_date}).
              </p>
              <textarea
                rows={3}
                value={rejectComment}
                onChange={(e) => setRejectComment(e.target.value)}
                placeholder="Informe o parecer / motivo da recusa..."
                className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-[#20a8d8]"
              />
              <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button onClick={() => setRejectingItem(null)} className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmReject}
                  disabled={isActionLoading}
                  className="px-4 py-1.5 rounded text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm"
                >
                  {isActionLoading ? 'Gravando...' : 'Confirmar Recusa'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE VISUALIZAÇÃO DE DOCUMENTO */}
        {viewingDocUrl && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-lg rounded p-6 text-center space-y-4 text-slate-800 shadow-lg">
              <h3 className="text-sm font-bold text-slate-800">Comprovante / Atestado Anexo</h3>
              <p className="text-xs text-slate-500">Visualização do documento enviado pelo colaborador.</p>
              <a
                href={viewingDocUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm"
              >
                Abrir Documento Original
              </a>
              <div>
                <button onClick={() => setViewingDocUrl(null)} className="text-xs text-slate-500 hover:text-slate-700">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ApprovalsHubScreen;
