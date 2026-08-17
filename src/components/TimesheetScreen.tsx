import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TimesheetPDFExporter } from './espelho/TimesheetPDFExporter';

// ==============================================================================
// TIPOS E INTERFACES
// ==============================================================================

export type AdjustmentType =
  | 'ESQUECIMENTO_PONTO'
  | 'ATESTADO_MEDICO'
  | 'SOLICITACAO_FOLGA'
  | 'ERRO_SISTEMA'
  | 'OUTROS';

export interface DayTimesheet {
  date: string; // YYYY-MM-DD
  dayOfWeek: string;
  isWeekend: boolean;
  entrada1?: string; // HH:mm
  saida1?: string;   // HH:mm
  entrada2?: string; // HH:mm
  saida2?: string;   // HH:mm
  totalWorkedMinutes: number;
  balanceMinutes: number; // Saldo relativo à jornada padrão de 8h (480 min)
  status: 'OK' | 'ODD_LOGS' | 'MISSING' | 'PENDING_ADJUSTMENT' | 'APPROVED_ADJUSTMENT' | 'WEEKEND';
  statusLabel: string;
  adjustmentId?: string;
  adjustmentObj?: any;
}

export interface DynamicAdjustmentFormData {
  date: string;
  adjustmentType: AdjustmentType;
  entrada1: string; // HH:mm
  saida1: string;   // HH:mm
  entrada2: string; // HH:mm
  saida2: string;   // HH:mm
  justificativa: string;
  file: File | null;
  approveImmediately: boolean; // Para Gestores/RH Admin
}

export interface EmployeeProfileSummary {
  id: string;
  fullName: string;
  cpf?: string;
  cargo: string;
  departamento: string;
  gestorId?: string | null;
}

// Badges de Status
const STATUS_BADGES: Record<
  DayTimesheet['status'],
  { label: string; bg: string; text: string; border: string }
> = {
  OK: {
    label: 'Normal',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    border: 'border-emerald-500/20',
  },
  ODD_LOGS: {
    label: 'Batida Ímpar',
    bg: 'bg-amber-500/10',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  MISSING: {
    label: 'Sem Registro',
    bg: 'bg-rose-500/10',
    text: 'text-rose-400',
    border: 'border-rose-500/30',
  },
  PENDING_ADJUSTMENT: {
    label: 'Ajuste Pendente',
    bg: 'bg-indigo-500/10',
    text: 'text-indigo-400',
    border: 'border-indigo-500/30',
  },
  APPROVED_ADJUSTMENT: {
    label: 'Ajuste Aprovado',
    bg: 'bg-blue-500/10',
    text: 'text-blue-400',
    border: 'border-blue-500/30',
  },
  WEEKEND: {
    label: 'Folga',
    bg: 'bg-slate-800/50',
    text: 'text-slate-400',
    border: 'border-slate-700/50',
  },
};

// Converte minutos para string formatada (+01:15 ou -02:00)
const formatMinutesToHHMM = (totalMinutes: number): string => {
  const isNegative = totalMinutes < 0;
  const absMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return isNegative ? `-${formatted}` : `+${formatted}`;
};

export const TimesheetScreen: React.FC = () => {
  const { profile } = useAuth();
  const today = new Date();

  const isManagerOrAdmin = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS
  // ----------------------------------------------------------------------------
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth()); // 0-11
  
  // Seleção e Busca de Funcionários (para Gestores e RH)
  const [employeesList, setEmployeesList] = useState<EmployeeProfileSummary[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(profile?.id || '');
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState<string>('');

  const [rawLogs, setRawLogs] = useState<any[]>([]);
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Estado do Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedDayForAdjustment, setSelectedDayForAdjustment] = useState<DayTimesheet | null>(null);

  const [formData, setFormData] = useState<DynamicAdjustmentFormData>({
    date: '',
    adjustmentType: 'ESQUECIMENTO_PONTO',
    entrada1: '08:00',
    saida1: '12:00',
    entrada2: '13:00',
    saida2: '17:00',
    justificativa: '',
    file: null,
    approveImmediately: isManagerOrAdmin,
  });

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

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

  // Atualiza selectedEmployeeId se profile mudar inicialmente
  useEffect(() => {
    if (profile?.id && !selectedEmployeeId) {
      setSelectedEmployeeId(profile.id);
    }
  }, [profile, selectedEmployeeId]);

  // ----------------------------------------------------------------------------
  // 1. BUSCA DE TODOS OS FUNCIONÁRIOS (RH_ADMIN / GESTOR)
  // ----------------------------------------------------------------------------
  const fetchEmployeesList = useCallback(async () => {
    if (!profile || !isManagerOrAdmin) return;

    if (isSupabaseConfigured) {
      try {
        let query = supabase.from('profiles').select('id, full_name, cpf, cargo, departamento, gestor_id');
        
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
      // Fallback local MVP com colaboradores fictícios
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

  // Lista de funcionários filtrada pelo campo de busca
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
  // 2. BUSCA DOS REGISTROS DE PONTO E SOLICITAÇÕES DO MÊS
  // ----------------------------------------------------------------------------
  const fetchMonthData = useCallback(async () => {
    const targetUserId = selectedEmployeeId || profile?.id;
    if (!targetUserId) return;
    setIsLoading(true);

    const startOfMonth = new Date(selectedYear, selectedMonth, 1).toISOString();
    const endOfMonth = new Date(selectedYear, selectedMonth + 1, 0, 23, 59, 59).toISOString();

    if (isSupabaseConfigured) {
      try {
        // Busca Pontos do Mês para o colaborador alvo
        const { data: logsData, error: logsError } = await supabase
          .from('time_logs')
          .select('*')
          .eq('user_id', targetUserId)
          .gte('timestamp', startOfMonth)
          .lte('timestamp', endOfMonth)
          .order('timestamp', { ascending: true });

        if (logsError) console.error('Erro ao buscar logs:', logsError);
        else setRawLogs(logsData || []);

        // Busca Ajustes do Mês para o colaborador alvo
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
      // Fallback MVP Local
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

  // ----------------------------------------------------------------------------
  // 3. CÁLCULO DINÂMICO DE HORAS TRABALHADAS E SALDO DIÁRIO
  // ----------------------------------------------------------------------------
  const timesheetData = useMemo<DayTimesheet[]>(() => {
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const result: DayTimesheet[] = [];

    // Agrupa logs por data (YYYY-MM-DD)
    const logsByDate: Record<string, any[]> = {};
    rawLogs.forEach((log) => {
      const dateKey = log.timestamp.split('T')[0];
      if (!logsByDate[dateKey]) logsByDate[dateKey] = [];
      logsByDate[dateKey].push(log);
    });

    // Mapeia solicitações por data
    const adjByDate: Record<string, any> = {};
    adjustments.forEach((adj) => {
      adjByDate[adj.target_date] = adj;
    });

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(selectedYear, selectedMonth, d);
      const dayOfWeekIndex = dateObj.getDay();
      const isWeekend = dayOfWeekIndex === 0 || dayOfWeekIndex === 6;
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

      const dayLogs = logsByDate[dateStr] || [];
      const dayAdj = adjByDate[dateStr];

      // Formatação das batidas
      const times = dayLogs.map((l) => {
        const timeObj = new Date(l.timestamp);
        return timeObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      });

      const entrada1 = times[0];
      const saida1 = times[1];
      const entrada2 = times[2];
      const saida2 = times[3];

      // Cálculo de minutos trabalhados
      let totalWorkedMinutes = 0;
      if (dayLogs.length >= 2) {
        const t0 = new Date(dayLogs[0].timestamp).getTime();
        const t1 = new Date(dayLogs[1].timestamp).getTime();
        totalWorkedMinutes += Math.round((t1 - t0) / 60000);
      }
      if (dayLogs.length >= 4) {
        const t2 = new Date(dayLogs[2].timestamp).getTime();
        const t3 = new Date(dayLogs[3].timestamp).getTime();
        totalWorkedMinutes += Math.round((t3 - t2) / 60000);
      }

      // Saldo do dia (em relação a 8h = 480min)
      const balanceMinutes = isWeekend ? 0 : totalWorkedMinutes - 480;

      // Determinação do Status
      let status: DayTimesheet['status'] = 'OK';
      let statusLabel = 'Normal';

      if (isWeekend) {
        status = 'WEEKEND';
        statusLabel = 'Final de Semana';
      } else if (dayAdj) {
        if (dayAdj.status === 'PENDING') {
          status = 'PENDING_ADJUSTMENT';
          statusLabel = 'Ajuste Solicitado';
        } else if (dayAdj.status === 'APPROVED') {
          status = 'APPROVED_ADJUSTMENT';
          statusLabel = 'Ajuste Aprovado';
        }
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
  // 4. ABRIR E SUBMETER MODAL DE AJUSTE DINÂMICO
  // ----------------------------------------------------------------------------
  const handleOpenModal = (day: DayTimesheet) => {
    setSelectedDayForAdjustment(day);
    setFormData({
      date: day.date,
      adjustmentType: day.status === 'ODD_LOGS' ? 'ESQUECIMENTO_PONTO' : 'ATESTADO_MEDICO',
      entrada1: day.entrada1 || '',
      saida1: day.saida1 || '',
      entrada2: day.entrada2 || '',
      saida2: day.saida2 || '',
      justificativa: isManagerOrAdmin
        ? `Ajuste de jornada realizado por ${profile?.fullName || 'Gestor/RH'}.`
        : '',
      file: null,
      approveImmediately: false, // Não marca aprovação imediata por padrão para evitar sobrescrever
    });
    setIsModalOpen(true);
  };

  // Função para aplicar Presets Rápidos de Horário
  const applyPresetSchedule = (type: 'STANDARD' | 'COMMERCIAL' | 'HALF_DAY' | 'CLEAR') => {
    if (type === 'STANDARD') {
      setFormData((prev) => ({ ...prev, entrada1: '08:00', saida1: '12:00', entrada2: '13:00', saida2: '17:00' }));
    } else if (type === 'COMMERCIAL') {
      setFormData((prev) => ({ ...prev, entrada1: '09:00', saida1: '12:00', entrada2: '13:00', saida2: '18:00' }));
    } else if (type === 'HALF_DAY') {
      setFormData((prev) => ({ ...prev, entrada1: '08:00', saida1: '12:00', entrada2: '', saida2: '' }));
    } else if (type === 'CLEAR') {
      setFormData((prev) => ({ ...prev, entrada1: '', saida1: '', entrada2: '', saida2: '' }));
    }
  };

  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUserId = selectedEmployeeId || profile?.id;
    if (!profile || !targetUserId || !selectedDayForAdjustment) return;

    setIsSubmitting(true);
    let comprovanteUrl: string | null = null;

    try {
      // Step A: Upload de comprovante se houver
      if (formData.file && isSupabaseConfigured) {
        const fileExt = formData.file.name.split('.').pop();
        const fileName = `atestado_${targetUserId}_${Date.now()}.${fileExt}`;
        const filePath = `atestados/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, formData.file);

        if (uploadError) {
          console.warn('Bucket de storage indisponível, usando fallback local:', uploadError);
        } else {
          const { data: publicUrlData } = supabase.storage
            .from('documents')
            .getPublicUrl(filePath);
          comprovanteUrl = publicUrlData.publicUrl;
        }
      }

      // Determina se o ajuste será aprovado de imediato (Gestor/RH)
      const isApprovedByManager = isManagerOrAdmin && formData.approveImmediately;
      const statusToSet = isApprovedByManager ? 'APPROVED' : 'PENDING';

      // Resumo dos horários formatados para salvar na justificativa/registro
      const scheduleSummary = `Entrada 1: ${formData.entrada1 || '--:--'} | Saída 1: ${formData.saida1 || '--:--'} | Entrada 2: ${formData.entrada2 || '--:--'} | Saída 2: ${formData.saida2 || '--:--'}`;

      // Step B: Salvar a solicitação na tabela 'time_adjustments'
      const payload = {
        user_id: targetUserId,
        adjustment_type: formData.adjustmentType,
        target_date: formData.date,
        target_time: formData.entrada1 || '08:00',
        justificativa: `${formData.justificativa}\n[Horários Dinâmicos]: ${scheduleSummary}`,
        comprovante_url: comprovanteUrl || (formData.file ? `http://local-storage/${formData.file.name}` : null),
        status: statusToSet,
        reviewed_by: isApprovedByManager ? profile.id : null,
        reviewed_at: isApprovedByManager ? new Date().toISOString() : null,
        review_comment: isApprovedByManager ? `Ajuste dinâmico aprovado por ${profile.fullName}` : null,
      };

      if (isSupabaseConfigured) {
        // Garantia de perfil existente em public.profiles para evitar erros de Foreign Key
        await supabase.from('profiles').upsert([
          {
            id: targetUserId,
            full_name: selectedEmployeeProfile?.fullName || 'Colaborador',
            email: selectedEmployeeProfile?.email || 'colaborador@rh.com',
            cargo: selectedEmployeeProfile?.cargo || 'Colaborador',
            departamento: selectedEmployeeProfile?.departamento || 'Geral',
            role: selectedEmployeeProfile?.role || 'COLABORADOR',
          }
        ], { onConflict: 'id' });

        const { error } = await supabase
          .from('time_adjustments')
          .insert([payload]);

        if (error) throw new Error(error.message);

        // Se o Gestor/RH aprovou direto, substitui de forma limpa as batidas daquela data
        if (isApprovedByManager) {
          const dayStart = `${formData.date}T00:00:00.000Z`;
          const dayEnd = `${formData.date}T23:59:59.999Z`;

          // Remove os pontos antigos desse dia para evitar acúmulo de batidas duplicadas
          await supabase
            .from('time_logs')
            .delete()
            .eq('user_id', targetUserId)
            .gte('timestamp', dayStart)
            .lte('timestamp', dayEnd);

          const timeEntries = [
            { time: formData.entrada1, type: 'ENTRADA' },
            { time: formData.saida1, type: 'PAUSA_INICIO' },
            { time: formData.entrada2, type: 'PAUSA_FIM' },
            { time: formData.saida2, type: 'SAIDA' },
          ].filter((t) => Boolean(t.time && t.time.trim() !== ''));

          if (timeEntries.length > 0) {
            const logsToInsert = timeEntries.map((t) => ({
              user_id: targetUserId,
              timestamp: `${formData.date}T${t.time}:00Z`,
              type: t.type,
              device_info: `Ajuste dinâmico realizado por ${profile.fullName}`,
            }));

            await supabase.from('time_logs').insert(logsToInsert);
          }
        }
      } else {
        // Guardar localmente no MVP
        const localKey = `time_adjustments_${targetUserId}`;
        const savedAdj = JSON.parse(localStorage.getItem(localKey) || '[]');
        savedAdj.push({ id: `adj-${Date.now()}`, ...payload });
        localStorage.setItem(localKey, JSON.stringify(savedAdj));

        if (isApprovedByManager) {
          const localLogsKey = `time_logs_${targetUserId}_all`;
          let savedLogs = JSON.parse(localStorage.getItem(localLogsKey) || '[]');
          
          // Remove os pontos antigos dessa data
          savedLogs = savedLogs.filter((l: any) => !l.timestamp.startsWith(formData.date));

          const timeEntries = [
            { time: formData.entrada1, type: 'ENTRADA' },
            { time: formData.saida1, type: 'PAUSA_INICIO' },
            { time: formData.entrada2, type: 'PAUSA_FIM' },
            { time: formData.saida2, type: 'SAIDA' },
          ].filter((t) => Boolean(t.time && t.time.trim() !== ''));

          timeEntries.forEach((t, idx) => {
            savedLogs.push({
              id: `log-${Date.now()}-${idx}`,
              user_id: targetUserId,
              timestamp: `${formData.date}T${t.time}:00Z`,
              type: t.type,
            });
          });

          localStorage.setItem(localLogsKey, JSON.stringify(savedLogs));
        }
      }

      // Step C: Recarregar dados do mês
      await fetchMonthData();

      setToast({
        type: 'success',
        message: isApprovedByManager
          ? `Horários do dia ${formData.date} ajustados e registrados dinamicamente com sucesso!`
          : `Solicitação de ajuste enviada com sucesso para o dia ${formData.date}!`,
      });

      setIsModalOpen(false);
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err.message || 'Erro ao enviar solicitação de ajuste.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------------------------------
  // 5. APROVAÇÃO / RECUSA RÁPIDA DE PENDÊNCIAS PELO GESTOR/RH
  // ----------------------------------------------------------------------------
  const handleQuickReviewAdjustment = async (adjId: string, newStatus: 'APPROVED' | 'REJECTED') => {
    if (!profile || !adjId) return;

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
      setToast({
        type: 'success',
        message: newStatus === 'APPROVED' ? 'Solicitação aprovada com sucesso!' : 'Solicitação recusada.',
      });
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err.message || 'Erro ao processar análise do ajuste.',
      });
    }
  };

  // Nomes dos Meses
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-6xl w-full mx-auto space-y-6">

        {/* BUSCA DE FUNCIONÁRIOS (PAINEL PARA GESTORES E RH ADMIN) */}
        {isManagerOrAdmin && (
          <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-700/60 rounded p-5 shadow-md text-white space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#20a8d8] bg-[#20a8d8]/10 px-2.5 py-1 rounded border border-[#20a8d8]/20">
                  Painel de Gestão de Ponto
                </span>
                <h2 className="text-base font-bold mt-2 flex items-center gap-2">
                  <svg className="w-5 h-5 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Consultar Espelho por Colaborador
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Selecione um funcionário da sua equipe para visualizar marcações e realizar ajustes dinâmicos.
                </p>
              </div>

              {/* Botão de retorno rápido para o próprio espelho */}
              {selectedEmployeeId !== profile?.id && (
                <button
                  onClick={() => {
                    setSelectedEmployeeId(profile?.id || '');
                    setEmployeeSearchQuery('');
                  }}
                  className="text-xs font-semibold text-[#20a8d8] hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3 py-1.5 rounded transition-all flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  Ver Meu Próprio Espelho
                </button>
              )}
            </div>

            {/* SELETOR E CAMPO DE BUSCA DE COLABORADOR */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Buscar Funcionário (Nome / CPF / Cargo)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={employeeSearchQuery}
                    onChange={(e) => setEmployeeSearchQuery(e.target.value)}
                    placeholder="Digite para filtrar..."
                    className="w-full bg-slate-800/90 border border-slate-600 rounded px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#20a8d8]"
                  />
                  {employeeSearchQuery && (
                    <button
                      onClick={() => setEmployeeSearchQuery('')}
                      className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-white"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase mb-1">
                  Selecionar Funcionário ({filteredEmployees.length})
                </label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-[#20a8d8] cursor-pointer"
                >
                  {filteredEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id} className="bg-slate-800 text-white">
                      {emp.fullName} - {emp.cargo} ({emp.departamento})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* HEADER E SELETOR DE MÊS/ANO */}
        <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
                <svg className="w-6 h-6 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Espelho de Ponto {selectedEmployeeProfile?.fullName ? `- ${selectedEmployeeProfile.fullName}` : 'Individual'}
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Cargo: <strong className="text-slate-700">{selectedEmployeeProfile?.cargo || 'Colaborador'}</strong> | 
              Departamento: <strong className="text-slate-700">{selectedEmployeeProfile?.departamento || 'Geral'}</strong>
            </p>
          </div>

          {/* Seletor de Mês/Ano & PDF Exporter */}
          <div className="flex flex-wrap items-center gap-3">
            {selectedEmployeeProfile && (
              <TimesheetPDFExporter
                employee={selectedEmployeeProfile}
                monthYear={`${monthNames[selectedMonth]}/${selectedYear}`}
                logs={timesheetData.map((d) => ({
                  date: d.date,
                  entrada: d.entrada1 || '',
                  pausaInicio: d.saida1 || '',
                  pausaFim: d.entrada2 || '',
                  saida: d.saida2 || '',
                  totalHours: `${Math.floor(d.totalWorkedMinutes / 60)}h ${d.totalWorkedMinutes % 60}m`,
                }))}
              />
            )}

            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded border border-slate-200">
              <button
                onClick={() => setSelectedMonth((prev) => (prev === 0 ? 11 : prev - 1))}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
              >
                ❮
              </button>
              <div className="flex items-center gap-2 px-2">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                >
                  {monthNames.map((name, idx) => (
                    <option key={name} value={idx} className="bg-white text-slate-800">
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-transparent text-xs font-bold text-[#20a8d8] focus:outline-none cursor-pointer"
                >
                  {[2024, 2025, 2026, 2027].map((yr) => (
                    <option key={yr} value={yr} className="bg-white text-slate-800">
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setSelectedMonth((prev) => (prev === 11 ? 0 : prev + 1))}
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
              >
                ❯
              </button>
            </div>
          </div>
        </header>

        {/* CARDS DE RESUMO DO MÊS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
            <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Horas Trabalhadas</span>
            <div className="text-2xl font-extrabold text-slate-800 font-mono">{monthSummary.workedFormatted}</div>
          </div>
          <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
            <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Saldo do Mês</span>
            <div className={`text-2xl font-extrabold font-mono ${monthSummary.balanceValue >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {monthSummary.balanceFormatted}
            </div>
          </div>
          <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
            <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Divergências</span>
            <div className="text-2xl font-extrabold text-amber-600 font-mono">{monthSummary.inconsistencies} dia(s)</div>
          </div>
        </div>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div className={`p-4 rounded border flex items-center justify-between text-xs font-semibold shadow-sm ${toast.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        )}

        {/* TABELA DO ESPELHO DE PONTO */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase">
                <tr>
                  <th className="py-3 px-4">Data / Dia</th>
                  <th className="py-3 px-3 text-center">Entrada 1</th>
                  <th className="py-3 px-3 text-center">Saída 1</th>
                  <th className="py-3 px-3 text-center">Entrada 2</th>
                  <th className="py-3 px-3 text-center">Saída 2</th>
                  <th className="py-3 px-3 text-center">Total Horas</th>
                  <th className="py-3 px-3 text-center">Saldo</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-slate-500 font-medium">
                      Carregando dados do espelho de ponto...
                    </td>
                  </tr>
                ) : (
                  timesheetData.map((day) => {
                    const badge = STATUS_BADGES[day.status];
                    const formattedDay = new Date(day.date + 'T00:00:00').toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                    });

                    return (
                      <tr key={day.date} className={`hover:bg-slate-50 transition-colors ${day.isWeekend ? 'bg-slate-50/70 text-slate-400' : ''}`}>
                        <td className="py-3 px-4 font-semibold text-slate-800 font-mono">
                          {formattedDay} <span className="text-[11px] text-slate-500 font-normal">({day.dayOfWeek})</span>
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-slate-800">{day.entrada1 || '--:--'}</td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-slate-800">{day.saida1 || '--:--'}</td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-slate-800">{day.entrada2 || '--:--'}</td>
                        <td className="py-3 px-3 text-center font-mono font-medium text-slate-800">{day.saida2 || '--:--'}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                          {day.totalWorkedMinutes > 0
                            ? `${String(Math.floor(day.totalWorkedMinutes / 60)).padStart(2, '0')}:${String(day.totalWorkedMinutes % 60).padStart(2, '0')}`
                            : '00:00'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold">
                          {day.isWeekend ? (
                            <span className="text-slate-400">00:00</span>
                          ) : (
                            <span className={day.balanceMinutes >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                              {formatMinutesToHHMM(day.balanceMinutes)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Ações para Ajuste Pendente (Gestor/RH) */}
                            {isManagerOrAdmin && day.status === 'PENDING_ADJUSTMENT' && day.adjustmentId && (
                              <>
                                <button
                                  onClick={() => handleQuickReviewAdjustment(day.adjustmentId!, 'APPROVED')}
                                  className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold hover:bg-emerald-700 shadow-xs"
                                  title="Aprovar Ajuste"
                                >
                                  Aprovar
                                </button>
                                <button
                                  onClick={() => handleQuickReviewAdjustment(day.adjustmentId!, 'REJECTED')}
                                  className="px-2 py-1 bg-red-600 text-white rounded text-[11px] font-bold hover:bg-red-700 shadow-xs"
                                  title="Recusar Ajuste"
                                >
                                  Recusar
                                </button>
                              </>
                            )}

                            {/* Botão de Solicitar ou Ajustar Ponto */}
                            {!day.isWeekend && (
                              <button
                                onClick={() => handleOpenModal(day)}
                                className={`px-2.5 py-1 rounded text-xs font-bold border transition-all ${
                                  isManagerOrAdmin
                                    ? 'bg-slate-800 text-white hover:bg-slate-900 border-slate-700 shadow-xs'
                                    : day.status === 'PENDING_ADJUSTMENT'
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                    : 'bg-[#20a8d8] text-white hover:bg-[#1b93be] border-transparent'
                                }`}
                              >
                                {isManagerOrAdmin
                                  ? 'Ajustar Horários'
                                  : day.status === 'PENDING_ADJUSTMENT'
                                  ? 'Enviado'
                                  : 'Solicitar Ajuste'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL DE AJUSTE DINÂMICO DE HORÁRIOS */}
        {isModalOpen && selectedDayForAdjustment && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-xl rounded-lg shadow-xl overflow-hidden p-6 space-y-5 text-slate-800">
              
              {/* CABEÇALHO DO MODAL */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <svg className="w-5 h-5 text-[#20a8d8]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {isManagerOrAdmin ? 'Ajuste Dinâmico de Horários (Gestor / RH)' : 'Solicitar Ajuste de Ponto'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Colaborador: <strong className="text-slate-700">{selectedEmployeeProfile?.fullName}</strong> | 
                    Data: <strong className="text-slate-700">{selectedDayForAdjustment.date}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm p-1 rounded hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>

              {/* BOTÕES DE PRESETS RÁPIDOS */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-md space-y-2">
                <span className="text-[11px] font-bold uppercase text-slate-500 block">
                  ⚡ Preenchimento Rápido de Horários
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyPresetSchedule('STANDARD')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
                  >
                    Padrão 8h (08:00 - 12:00 - 13:00 - 17:00)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetSchedule('COMMERCIAL')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
                  >
                    Comercial (09:00 - 12:00 - 13:00 - 18:00)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetSchedule('HALF_DAY')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-semibold text-slate-700 transition-colors shadow-2xs"
                  >
                    Meio Período (08:00 - 12:00)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPresetSchedule('CLEAR')}
                    className="px-2 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded text-xs font-semibold transition-colors"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmitAdjustment} className="space-y-4">
                
                {/* GRADE DE AJUSTE DINÂMICO DOS 4 HORÁRIOS */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Horários da Jornada (Edite os turnos desejados)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/50 p-3 rounded border border-slate-200">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">Entrada 1</span>
                      <input
                        type="time"
                        value={formData.entrada1}
                        onChange={(e) => setFormData({ ...formData, entrada1: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded p-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">Saída 1 (Almoço)</span>
                      <input
                        type="time"
                        value={formData.saida1}
                        onChange={(e) => setFormData({ ...formData, saida1: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded p-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">Entrada 2 (Volta)</span>
                      <input
                        type="time"
                        value={formData.entrada2}
                        onChange={(e) => setFormData({ ...formData, entrada2: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded p-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] font-bold text-slate-600 mb-1">Saída 2</span>
                      <input
                        type="time"
                        value={formData.saida2}
                        onChange={(e) => setFormData({ ...formData, saida2: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded p-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Motivo do Ajuste *</label>
                  <select
                    value={formData.adjustmentType}
                    onChange={(e) => setFormData({ ...formData, adjustmentType: e.target.value as AdjustmentType })}
                    className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                  >
                    <option value="ESQUECIMENTO_PONTO">Esquecimento de Marcação</option>
                    <option value="ATESTADO_MEDICO">Atestado Médico / Declaração</option>
                    <option value="SOLICITACAO_FOLGA">Solicitação de Folga / Abono</option>
                    <option value="ERRO_SISTEMA">Erro de Leitor / App</option>
                    <option value="OUTROS">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Justificativa / Observação *</label>
                  <textarea
                    required
                    rows={3}
                    value={formData.justificativa}
                    onChange={(e) => setFormData({ ...formData, justificativa: e.target.value })}
                    placeholder="Informe a justificativa detalhada do ajuste..."
                    className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-[#20a8d8]"
                  />
                </div>

                {/* Opção exclusiva para Gestor / RH Admin */}
                {isManagerOrAdmin && (
                  <div className="p-3 bg-[#20a8d8]/10 border border-[#20a8d8]/30 rounded flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="approveImmediately"
                      checked={formData.approveImmediately}
                      onChange={(e) => setFormData({ ...formData, approveImmediately: e.target.checked })}
                      className="w-4 h-4 text-[#20a8d8] rounded focus:ring-[#20a8d8] cursor-pointer"
                    />
                    <label htmlFor="approveImmediately" className="text-xs font-bold text-slate-800 cursor-pointer">
                      Aprovar e atualizar todas as batidas de ponto no histórico dinamicamente
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Anexar Comprovante / Atestado (Opcional)</label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 text-xs text-slate-700"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded text-xs font-bold text-white bg-[#20a8d8] hover:bg-[#1b93be] shadow-sm"
                  >
                    {isSubmitting
                      ? 'Processando...'
                      : isManagerOrAdmin && formData.approveImmediately
                      ? 'Aprovar e Salvar Horários'
                      : 'Enviar Solicitação'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default TimesheetScreen;
