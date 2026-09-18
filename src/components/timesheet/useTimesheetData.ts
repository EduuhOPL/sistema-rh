import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { UserProfile } from '../../context/AuthContext';
import { DayTimesheet, EmployeeProfileSummary } from './types';
import { applyApprovedSlotAdjustments, extractHHMM, formatMinutesToHHMM, parseHHMMToMinutes } from './utils';

interface RealtimeAdjustmentNotification {
  status: 'APPROVED' | 'REJECTED';
  message: string;
  timestamp: string;
}

export function useTimesheetData(profile: UserProfile | null, isManagerOrAdmin: boolean) {
  const today = new Date();

  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth()); // 0-11

  const [employeesList, setEmployeesList] = useState<EmployeeProfileSummary[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(profile?.id || '');
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState<string>('');

  const [rawLogs, setRawLogs] = useState<any[]>([]);
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [realtimeNotification, setRealtimeNotification] = useState<RealtimeAdjustmentNotification | null>(null);

  // Perfil do colaborador selecionado no momento
  const selectedEmployeeProfile = useMemo(() => {
    if (!selectedEmployeeId || selectedEmployeeId === profile?.id) {
      return profile;
    }
    const found = employeesList.find((e) => e.id === selectedEmployeeId);
    if (found) {
      return {
        id: found.id,
        email: `${found.fullName.toLowerCase().replace(/\s+/g, '.')}@rh.com`,
        fullName: found.fullName,
        role: 'COLABORADOR' as const,
        cargo: found.cargo,
        departamento: found.departamento,
        gestorId: found.gestorId,
      };
    }
    return profile;
  }, [selectedEmployeeId, employeesList, profile]);

  // Atualiza selectedEmployeeId se o perfil do usuário logado carregar posteriormente
  useEffect(() => {
    if (profile?.id && !selectedEmployeeId) {
      setSelectedEmployeeId(profile.id);
    }
  }, [profile, selectedEmployeeId]);

  // ----------------------------------------------------------------------------
  // 1. CARREGAR LISTA DE COLABORADORES (PARA GESTORES E RH ADMIN)
  // ----------------------------------------------------------------------------
  const fetchEmployeesList = useCallback(async () => {
    if (!profile || !isManagerOrAdmin) return;

    if (isSupabaseConfigured) {
      try {
        let query = supabase
          .from('profiles_detail')
          .select('id, full_name, cpf, cargo, departamento, gestor_id')
          .eq('is_platform_owner', false);

        // Se for GESTOR comum, filtra por liderados + ele mesmo
        if (profile.role === 'GESTOR') {
          query = query.or(`gestor_id.eq.${profile.id},id.eq.${profile.id}`);
        }

        const { data, error } = await query.order('full_name', { ascending: true });

        if (error) {
          console.error('Erro ao buscar lista de funcionários:', error);
        } else if (data) {
          setEmployeesList(
            data.map((d: any) => ({
              id: d.id,
              fullName: d.full_name,
              cpf: d.cpf,
              cargo: d.cargo,
              departamento: d.departamento,
              gestorId: d.gestor_id,
            }))
          );
        }
      } catch (err) {
        console.error('Erro ao carregar colaboradores:', err);
      }
    } else {
      // Fallback local com colaboradores fictícios
      const mockList: EmployeeProfileSummary[] = [
        {
          id: profile.id,
          fullName: profile.fullName || 'Você (Logado)',
          cargo: profile.cargo || 'Colaborador',
          departamento: profile.departamento || 'Geral',
        },
        {
          id: 'c3333333-3333-3333-3333-333333333333',
          fullName: 'Eduardo Souza',
          cpf: '333.444.555-66',
          cargo: 'Engenheiro de Software Sênior',
          departamento: 'Tecnologia da Informação',
        },
        {
          id: 'c4444444-4444-4444-4444-444444444444',
          fullName: 'Beatriz Lima',
          cpf: '444.555.666-77',
          cargo: 'UX/UI Designer',
          departamento: 'Produto & Design',
        },
        {
          id: 'c5555555-5555-5555-5555-555555555555',
          fullName: 'Lucas Mendes',
          cpf: '555.666.777-88',
          cargo: 'Analista Financeiro',
          departamento: 'Financeiro',
        },
      ];
      setEmployeesList(mockList);
    }
  }, [profile, isManagerOrAdmin]);

  useEffect(() => {
    fetchEmployeesList();
  }, [fetchEmployeesList]);

  // Lista filtrada pelo campo de busca
  const filteredEmployees = useMemo(() => {
    if (!employeeSearchQuery.trim()) return employeesList;
    const q = employeeSearchQuery.toLowerCase();
    return employeesList.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        (e.cpf && e.cpf.includes(q)) ||
        e.cargo.toLowerCase().includes(q) ||
        e.departamento.toLowerCase().includes(q)
    );
  }, [employeesList, employeeSearchQuery]);

  // ----------------------------------------------------------------------------
  // 2. BUSCA DOS REGISTROS DE PONTO E TRATAMENTOS DO MÊS
  // ----------------------------------------------------------------------------
  const fetchMonthData = useCallback(async () => {
    const targetUserId = selectedEmployeeId || profile?.id;
    if (!targetUserId) return;
    setIsLoading(true);

    const startOfMonth = new Date(selectedYear, selectedMonth, 1).toISOString();
    const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59).toISOString();

    if (isSupabaseConfigured) {
      try {
        // Busca batidas originais do colaborador no mês
        const { data: logsData, error: logsError } = await supabase
          .from('time_logs')
          .select('*')
          .eq('user_id', targetUserId)
          .gte('timestamp', startOfMonth)
          .lte('timestamp', endOfMonth)
          .order('timestamp', { ascending: true });

        if (logsError) console.error('Erro ao buscar logs:', logsError);
        else setRawLogs(logsData || []);

        // Busca tratamentos/ajustes de ponto no mês
        const { data: adjData, error: adjError } = await supabase
          .from('time_adjustments')
          .select('*')
          .eq('user_id', targetUserId)
          .gte('target_date', startOfMonth.split('T')[0])
          .lte('target_date', endOfMonth.split('T')[0]);

        if (adjError) console.error('Erro ao buscar ajustes:', adjError);
        else setAdjustments(adjData || []);
      } catch (err) {
        console.error('Erro de requisição:', err);
      }
    } else {
      // Fallback local MVP
      const localLogsKey = `time_logs_${targetUserId}_all`;
      const savedLogs = localStorage.getItem(localLogsKey) || '[]';
      setRawLogs(JSON.parse(savedLogs));

      const localAdjKey = `time_adjustments_${targetUserId}`;
      const savedAdj = localStorage.getItem(localAdjKey) || '[]';
      setAdjustments(JSON.parse(savedAdj));
    }

    setIsLoading(false);
  }, [profile, selectedEmployeeId, selectedYear, selectedMonth]);

  useEffect(() => {
    fetchMonthData();
  }, [fetchMonthData]);

  // Inscrição em canal WebSocket para escutar aprovações/rejeições do gestor em tempo real
  useEffect(() => {
    if (!profile?.id || !isSupabaseConfigured) return;

    const channel = supabase
      .channel(`timesheet_user_${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'time_adjustments',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload: any) => {
          const newStatus = payload.new?.status;
          if (newStatus === 'APPROVED' || newStatus === 'REJECTED') {
            setRealtimeNotification({
              status: newStatus,
              message:
                newStatus === 'APPROVED'
                  ? 'Seu ajuste de ponto foi APROVADO pelo gestor! O espelho foi recalculado em tempo real.'
                  : 'Seu ajuste de ponto foi REJEITADO pelo gestor.',
              timestamp: new Date().toLocaleTimeString(),
            });
            fetchMonthData();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, fetchMonthData]);

  // ----------------------------------------------------------------------------
  // 3. CONSOLIDAÇÃO DO ESPELHO DE PONTO (PORTARIA 671/MTP)
  // ----------------------------------------------------------------------------
  const timesheetData = useMemo<DayTimesheet[]>(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const result: DayTimesheet[] = [];

    // Agrupa logs originais por data (YYYY-MM-DD)
    const logsByDate: Record<string, any[]> = {};
    rawLogs.forEach((log) => {
      const dateKey = log.timestamp.split('T')[0];
      if (!logsByDate[dateKey]) logsByDate[dateKey] = [];
      logsByDate[dateKey].push(log);
    });

    // Mapeia tratamentos/ajustes por data (pode haver um por marcacao)
    const adjByDate: Record<string, any[]> = {};
    adjustments.forEach((adj) => {
      (adjByDate[adj.target_date] ??= []).push(adj);
    });

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(selectedYear, selectedMonth, d);
      const dayOfWeekIndex = dateObj.getDay();
      const isWeekend = dayOfWeekIndex === 0 || dayOfWeekIndex === 6;
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

      const dayLogs = logsByDate[dateStr] || [];
      const dayAdjs = adjByDate[dateStr] || [];
      const dayAdj = dayAdjs[dayAdjs.length - 1];
      const hasPending = dayAdjs.some((a) => a.status === 'PENDING');
      const hasApproved = dayAdjs.some((a) => a.status === 'APPROVED');

      // Formatação das batidas registradas (extração direta HH:mm sem deslocamento fuso)
      const times = dayLogs.map((l) => extractHHMM(l.timestamp));

      // Tratamentos aprovados sobrepoem o horario da marcacao; a batida original nao e alterada
      const [entrada1, saida1, entrada2, saida2] = applyApprovedSlotAdjustments(times, dayAdjs);

      // Cálculo determinístico de minutos trabalhados
      let totalWorkedMinutes = 0;
      const m0 = parseHHMMToMinutes(entrada1);
      const m1 = parseHHMMToMinutes(saida1);
      const m2 = parseHHMMToMinutes(entrada2);
      const m3 = parseHHMMToMinutes(saida2);

      if (m0 !== null && m1 !== null && m1 >= m0) {
        totalWorkedMinutes += m1 - m0;
      }
      if (m2 !== null && m3 !== null && m3 >= m2) {
        totalWorkedMinutes += m3 - m2;
      }

      // Saldo do dia (em relação à jornada padrão de 8h = 480 min)
      const balanceMinutes = isWeekend ? 0 : totalWorkedMinutes - 480;

      // Status legal do dia
      let status: DayTimesheet['status'] = 'OK';
      let statusLabel = 'Normal';

      if (isWeekend) {
        status = 'WEEKEND';
        statusLabel = 'Final de Semana';
      } else if (hasPending) {
        status = 'PENDING_ADJUSTMENT';
        statusLabel = 'Tratamento Pendente';
      } else if (hasApproved) {
        status = 'APPROVED_ADJUSTMENT';
        statusLabel = 'Tratado (Portaria 671)';
      } else if (dayLogs.length % 2 !== 0) {
        status = 'ODD_LOGS';
        statusLabel = 'Batida Ímpar';
      } else if (dayLogs.length === 0) {
        status = 'MISSING';
        statusLabel = 'Sem Registro';
      }

      result.push({
        date: dateStr,
        dayOfWeek: daysOfWeek[dayOfWeekIndex],
        isWeekend,
        entrada1,
        saida1,
        entrada2,
        saida2,
        totalWorkedMinutes,
        balanceMinutes,
        status,
        statusLabel,
        adjustmentId: dayAdj?.id,
        adjustmentObj: dayAdj,
      });
    }

    return result;
  }, [selectedYear, selectedMonth, rawLogs, adjustments]);

  // Totais do Mês
  const monthSummary = useMemo(() => {
    let totalWorked = 0;
    let totalBalance = 0;
    let inconsistencies = 0;

    timesheetData.forEach((d) => {
      if (!d.isWeekend) {
        totalWorked += d.totalWorkedMinutes;
        totalBalance += d.balanceMinutes;
        if (d.status === 'ODD_LOGS' || d.status === 'MISSING') inconsistencies++;
      }
    });

    return {
      workedFormatted: `${Math.floor(totalWorked / 60)}h ${totalWorked % 60}m`,
      balanceFormatted: formatMinutesToHHMM(totalBalance),
      balanceValue: totalBalance,
      inconsistencies,
    };
  }, [timesheetData]);

  // ----------------------------------------------------------------------------
  // APROVAÇÃO / RECUSA RÁPIDA DE PENDÊNCIAS PELO GESTOR/RH
  // ----------------------------------------------------------------------------
  const handleQuickReviewAdjustment = async (
    adjId: string,
    newStatus: 'APPROVED' | 'REJECTED'
  ): Promise<{ ok: boolean; message: string }> => {
    if (!profile || !adjId) return { ok: false, message: 'Sessão inválida.' };

    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('time_adjustments')
          .update({
            status: newStatus,
            reviewed_by: profile.id,
            reviewed_at: new Date().toISOString(),
            review_comment: newStatus === 'APPROVED' ? 'Aprovado pelo Espelho' : 'Recusado pelo Espelho',
          })
          .eq('id', adjId);

        if (error) throw new Error(error.message);
      } else {
        const targetUserId = selectedEmployeeId || profile.id;
        const localKey = `time_adjustments_${targetUserId}`;
        const savedAdj = JSON.parse(localStorage.getItem(localKey) || '[]');
        const updated = savedAdj.map((item: any) =>
          item.id === adjId
            ? { ...item, status: newStatus, reviewed_by: profile.id, reviewed_at: new Date().toISOString() }
            : item
        );
        localStorage.setItem(localKey, JSON.stringify(updated));
      }

      await fetchMonthData();
      return {
        ok: true,
        message: newStatus === 'APPROVED' ? 'Tratamento aprovado com sucesso!' : 'Solicitação recusada.',
      };
    } catch (err: any) {
      return { ok: false, message: err.message || 'Erro ao processar análise do ajuste.' };
    }
  };

  return {
    selectedYear,
    setSelectedYear,
    selectedMonth,
    setSelectedMonth,
    employeesList,
    filteredEmployees,
    selectedEmployeeId,
    setSelectedEmployeeId,
    employeeSearchQuery,
    setEmployeeSearchQuery,
    selectedEmployeeProfile,
    isLoading,
    timesheetData,
    monthSummary,
    realtimeNotification,
    dismissRealtimeNotification: () => setRealtimeNotification(null),
    handleQuickReviewAdjustment,
    fetchMonthData,
  };
}
