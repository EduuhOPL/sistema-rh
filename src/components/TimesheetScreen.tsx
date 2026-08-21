import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TimesheetPDFExporter } from './espelho/TimesheetPDFExporter';
import { Skeleton } from './ui';

// ==============================================================================
// TIPOS E INTERFACES - PORTARIA 671/MTP COMPLIANT
// ==============================================================================

export type AdjustmentType =
  | 'ESQUECIMENTO_PONTO'
  | 'ATESTADO_MEDICO'
  | 'SOLICITACAO_FOLGA'
  | 'ERRO_SISTEMA'
  | 'OUTROS';

export type ClockSlotType = 'ENTRADA_1' | 'SAIDA_1' | 'ENTRADA_2' | 'SAIDA_2' | 'OUTRA';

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

export interface SingleTimeAdjustmentFormData {
  date: string;
  slot: ClockSlotType;
  targetTime: string; // HH:mm (Sem nenhum valor padrão hardcoded no sistema)
  adjustmentType: AdjustmentType;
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

// Badges de Status do Espelho de Ponto
const STATUS_BADGES: Record<
  DayTimesheet['status'],
  { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  OK: { label: 'Normal', variant: 'success' },
  ODD_LOGS: { label: 'Batida Ímpar', variant: 'warning' },
  MISSING: { label: 'Sem Registro', variant: 'danger' },
  PENDING_ADJUSTMENT: { label: 'Tratamento Pendente', variant: 'warning' },
  APPROVED_ADJUSTMENT: { label: 'Tratado (Portaria 671)', variant: 'info' },
  WEEKEND: { label: 'Folga', variant: 'neutral' },
};

// Mapeamento legível de turnos/slots
const SLOT_LABELS: Record<ClockSlotType, string> = {
  ENTRADA_1: 'Entrada 1 (Início Expediente)',
  SAIDA_1: 'Saída 1 (Intervalo / Almoço)',
  ENTRADA_2: 'Entrada 2 (Retorno Intervalo)',
  SAIDA_2: 'Saída 2 (Fim Expediente)',
  OUTRA: 'Outra Marcação Avulsa',
};

// Mapeamento de slots para tipos de log
const SLOT_LOG_TYPES: Record<ClockSlotType, 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA'> = {
  ENTRADA_1: 'ENTRADA',
  SAIDA_1: 'PAUSA_INICIO',
  ENTRADA_2: 'PAUSA_FIM',
  SAIDA_2: 'SAIDA',
  OUTRA: 'ENTRADA',
};

// Auxiliar: Converte minutos totais para HH:mm (+01:15 ou -02:00)
const formatMinutesToHHMM = (totalMinutes: number): string => {
  const isNegative = totalMinutes < 0;
  const absMinutes = Math.abs(totalMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  const formatted = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return isNegative ? `-${formatted}` : `+${formatted}`;
};

// Auxiliar determinístico: Extrai "HH:mm" de uma string ISO sem sofrer com fusos horários
const extractHHMM = (timestampStr: any): string => {
  if (!timestampStr) return '';
  if (typeof timestampStr === 'string' && timestampStr.includes('T')) {
    const timePart = timestampStr.split('T')[1]?.substring(0, 5);
    if (timePart && timePart.length === 5 && timePart.includes(':')) {
      return timePart;
    }
  }
  const dateObj = new Date(timestampStr);
  if (isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};

// Auxiliar determinístico: Converte string "HH:mm" em minutos desde o início do dia
const parseHHMMToMinutes = (timeStr?: string): number | null => {
  if (!timeStr || !timeStr.includes(':')) return null;
  const [h, m] = timeStr.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
};

export const TimesheetScreen: React.FC = () => {
  const { profile } = useAuth();
  const today = new Date();

  const isManagerOrAdmin = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS PRINCIPAIS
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

  // Estado do Modal de Tratamento de Ponto
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedDayForAdjustment, setSelectedDayForAdjustment] = useState<DayTimesheet | null>(null);

  const [formData, setFormData] = useState<SingleTimeAdjustmentFormData>({
    date: '',
    slot: 'ENTRADA_1',
    targetTime: '', // Estritamente sem valores padrão hardcoded no código!
    adjustmentType: 'ESQUECIMENTO_PONTO',
    justificativa: '',
    file: null,
    approveImmediately: false,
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

  // Atualiza selectedEmployeeId se o perfil do usuário logado carregar posteriormente
  useEffect(() => {
    if (profile?.id && !selectedEmployeeId) {
      setSelectedEmployeeId(profile.id);
    }
  }, [profile, selectedEmployeeId]);

  // Notificação Push em Tempo Real via WebSocket (Supabase Realtime)
  const [realtimeNotification, setRealtimeNotification] = useState<{
    status: 'APPROVED' | 'REJECTED';
    message: string;
    timestamp: string;
  } | null>(null);

  // ----------------------------------------------------------------------------
  // 1. CARREGAR LISTA DE COLABORADORES (PARA GESTORES E RH ADMIN)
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

    // Mapeia tratamentos/ajustes por data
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

      // Formatação das batidas registradas (extração direta HH:mm sem deslocamento fuso)
      const times = dayLogs.map((l) => extractHHMM(l.timestamp));

      const entrada1 = times[0];
      const saida1 = times[1];
      const entrada2 = times[2];
      const saida2 = times[3];

      // Cálculo determinístico de minutos trabalhados
      let totalWorkedMinutes = 0;
      const m0 = parseHHMMToMinutes(entrada1);
      const m1 = parseHHMMToMinutes(saida1);
      const m2 = parseHHMMToMinutes(entrada2);
      const m3 = parseHHMMToMinutes(saida2);

      if (m0 !== null && m1 !== null && m1 >= m0) {
        totalWorkedMinutes += (m1 - m0);
      }
      if (m2 !== null && m3 !== null && m3 >= m2) {
        totalWorkedMinutes += (m3 - m2);
      }

      // Saldo do dia (em relação à jornada padrão de 8h = 480 min)
      const balanceMinutes = isWeekend ? 0 : totalWorkedMinutes - 480;

      // Status legal do dia
      let status: DayTimesheet['status'] = 'OK';
      let statusLabel = 'Normal';

      if (isWeekend) {
        status = 'WEEKEND';
        statusLabel = 'Final de Semana';
      } else if (dayAdj) {
        if (dayAdj.status === 'PENDING') {
          status = 'PENDING_ADJUSTMENT';
          statusLabel = 'Tratamento Pendente';
        } else if (dayAdj.status === 'APPROVED') {
          status = 'APPROVED_ADJUSTMENT';
          statusLabel = 'Tratado (Portaria 671)';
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
  // 4. ABRIR MODAL DE TRATAMENTO DIRETO AO CLICAR NA CÉLULA
  // ----------------------------------------------------------------------------
  const handleOpenModalForSlot = (
    day: DayTimesheet,
    slot: ClockSlotType = 'ENTRADA_1',
    existingTime?: string
  ) => {
    setSelectedDayForAdjustment(day);

    // Usa o horário existente se houver, ou inicia ESTRITAMENTE VAZIO ('')
    let timeToUse = existingTime || '';
    if (!timeToUse) {
      if (slot === 'ENTRADA_1') timeToUse = day.entrada1 || '';
      else if (slot === 'SAIDA_1') timeToUse = day.saida1 || '';
      else if (slot === 'ENTRADA_2') timeToUse = day.entrada2 || '';
      else if (slot === 'SAIDA_2') timeToUse = day.saida2 || '';
    }

    setFormData({
      date: day.date,
      slot,
      targetTime: timeToUse, // Sem horários padrão no código!
      adjustmentType: day.status === 'ODD_LOGS' ? 'ESQUECIMENTO_PONTO' : 'ATESTADO_MEDICO',
      justificativa: '',
      file: null,
      approveImmediately: false,
    });
    setIsModalOpen(true);
  };

  // ----------------------------------------------------------------------------
  // SUBMETER TRATAMENTO DE PONTO (CONFORMIDADE PORTARIA 671)
  // ----------------------------------------------------------------------------
  const handleSubmitAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUserId = selectedEmployeeId || profile?.id;
    if (!profile || !targetUserId || !selectedDayForAdjustment) return;

    if (!formData.targetTime.trim()) {
      setToast({
        type: 'error',
        message: 'Por favor, informe o horário específico desejado (ex: 08:30).',
      });
      return;
    }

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

      const slotName = SLOT_LABELS[formData.slot];
      const logType = SLOT_LOG_TYPES[formData.slot];

      // Step B: Registro do tratamento na tabela 'time_adjustments' (Art. 84 - Portaria 671)
      const payload = {
        user_id: targetUserId,
        adjustment_type: formData.adjustmentType,
        target_date: formData.date,
        target_time: formData.targetTime,
        justificativa: `[${slotName}]: ${formData.justificativa}`,
        comprovante_url: comprovanteUrl || (formData.file ? `http://local-storage/${formData.file.name}` : null),
        status: statusToSet,
        reviewed_by: isApprovedByManager ? profile.id : null,
        reviewed_at: isApprovedByManager ? new Date().toISOString() : null,
        review_comment: isApprovedByManager ? `Tratamento do horário ${formData.targetTime} aprovado por ${profile.fullName}` : null,
      };

      if (isSupabaseConfigured) {
        // Garantia de perfil em public.profiles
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

        // Se o Gestor/RH aprovou direto, insere/atualiza o horário tratado em 'time_logs'
        if (isApprovedByManager) {
          const logTimestamp = `${formData.date}T${formData.targetTime}:00`;

          await supabase.from('time_logs').insert([
            {
              user_id: targetUserId,
              timestamp: logTimestamp,
              type: logType,
              device_info: `Tratamento Portaria 671 (${slotName}) efetuado por ${profile.fullName}`,
            },
          ]);
        }
      } else {
        // Guardar localmente no MVP
        const localKey = `time_adjustments_${targetUserId}`;
        const savedAdj = JSON.parse(localStorage.getItem(localKey) || '[]');
        savedAdj.push({ id: `adj-${Date.now()}`, ...payload });
        localStorage.setItem(localKey, JSON.stringify(savedAdj));

        if (isApprovedByManager) {
          const localLogsKey = `time_logs_${targetUserId}_all`;
          const savedLogs = JSON.parse(localStorage.getItem(localLogsKey) || '[]');
          
          savedLogs.push({
            id: `log-${Date.now()}`,
            user_id: targetUserId,
            timestamp: `${formData.date}T${formData.targetTime}:00`,
            type: logType,
          });

          localStorage.setItem(localLogsKey, JSON.stringify(savedLogs));
        }
      }

      // Step C: Recarregar dados do mês
      await fetchMonthData();

      setToast({
        type: 'success',
        message: isApprovedByManager
          ? `Horário (${formData.targetTime}) do dia ${formData.date} tratado e registrado com sucesso!`
          : `Solicitação de tratamento para o horário ${formData.targetTime} enviada com sucesso!`,
      });

      setIsModalOpen(false);
    } catch (err: any) {
      setToast({
        type: 'error',
        message: err.message || 'Erro ao enviar solicitação de tratamento.',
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
        message: newStatus === 'APPROVED' ? 'Tratamento aprovado com sucesso!' : 'Solicitação recusada.',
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
    <div className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-6xl w-full mx-auto space-y-6">

        {/* NOTIFICAÇÃO PUSH EM TEMPO REAL VIA WEBSOCKET */}
        {realtimeNotification && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between gap-4 shadow-md ${
              realtimeNotification.status === 'APPROVED'
                ? 'bg-ok-soft border-ok/30 text-ok'
                : 'bg-crit-soft border-crit/30 text-crit'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-ok animate-ping" />
              <div>
                <strong className="text-xs font-bold block">
                  {realtimeNotification.status === 'APPROVED' ? '✓ Atualização em Tempo Real (Aprovado)' : '✕ Atualização em Tempo Real (Rejeitado)'}
                </strong>
                <p className="text-xs">{realtimeNotification.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-ink-muted">{realtimeNotification.timestamp}</span>
              <button
                onClick={() => setRealtimeNotification(null)}
                className="text-xs font-bold px-2 py-1 bg-app-surface hover:bg-app-raised rounded border border-line"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* BUSCA DE FUNCIONÁRIOS (PAINEL PARA GESTORES E RH ADMIN) */}
        {isManagerOrAdmin && (
          <div className="bg-nav-bg border border-nav-line rounded-xl p-5 shadow-sm text-nav-text space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded border border-accent/20">
                  Gestão de Espelho de Ponto (Portaria 671/MTP)
                </span>
                <h2 className="text-base font-bold mt-2 flex items-center gap-2 text-white">
                  <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Painel de Supervisão e Auditoria de Ponto
                </h2>
                <p className="text-xs text-nav-text mt-1">
                  Selecione qualquer colaborador da organização para inspecionar, auditar ou tratar inconsistências.
                </p>
              </div>

              {selectedEmployeeId && selectedEmployeeId !== profile?.id && (
                <button
                  onClick={() => setSelectedEmployeeId(profile?.id || '')}
                  className="text-xs font-semibold text-accent hover:text-white bg-nav-active hover:bg-nav-active/80 border border-nav-line px-3 py-1.5 rounded transition-all flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <span>✕ Limpar seleção</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-nav-text">Filtrar Colaborador por Nome, CPF ou Matrícula:</label>
                <div className="relative">
                  <input
                    type="text"
                    value={employeeSearchQuery}
                    onChange={(e) => setEmployeeSearchQuery(e.target.value)}
                    placeholder="Digite o nome, CPF ou cargo..."
                    className="w-full bg-nav-active border border-nav-line rounded px-3 py-2 text-xs text-white placeholder-nav-group focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-nav-text">Ou selecione diretamente na listagem ({employeesList.length} colaboradores):</label>
                <select
                  value={selectedEmployeeId || ''}
                  onChange={(e) => setSelectedEmployeeId(e.target.value || null)}
                  className="w-full bg-nav-active border border-nav-line rounded px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-accent cursor-pointer"
                >
                  <option value="">-- Meu Próprio Espelho de Ponto --</option>
                  {employeesList.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.cargo} • {emp.departamento})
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
                <svg className="w-6 h-6 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                  className="bg-transparent text-xs font-bold text-accent focus:outline-none cursor-pointer"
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
                  Array.from({ length: 8 }).map((_, i) => (
                    <tr key={`skeleton-${i}`} className="h-[44px]">
                      <td className="py-3 px-4">
                        <Skeleton className="h-4 w-28 rounded" />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Skeleton className="h-7 w-16 mx-auto rounded" />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Skeleton className="h-7 w-16 mx-auto rounded" />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Skeleton className="h-7 w-16 mx-auto rounded" />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <Skeleton className="h-7 w-16 mx-auto rounded" />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Skeleton className="h-4 w-12 mx-auto rounded" />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Skeleton className="h-4 w-12 mx-auto rounded" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Skeleton className="h-5 w-20 mx-auto rounded-full" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Skeleton className="h-7 w-20 ml-auto rounded" />
                      </td>
                    </tr>
                  ))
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
                        
                        {/* CÉLULAS CLICÁVEIS DE HORÁRIO INDIVIDUAL */}
                        {(['ENTRADA_1', 'SAIDA_1', 'ENTRADA_2', 'SAIDA_2'] as const).map((slotKey) => {
                          const value =
                            slotKey === 'ENTRADA_1' ? day.entrada1 :
                            slotKey === 'SAIDA_1' ? day.saida1 :
                            slotKey === 'ENTRADA_2' ? day.entrada2 : day.saida2;

                          return (
                            <td key={slotKey} className="py-2 px-2 text-center">
                              {!day.isWeekend ? (
                                <button
                                  type="button"
                                  onClick={() => handleOpenModalForSlot(day, slotKey, value)}
                                  className={`group w-full py-1.5 px-2 rounded font-mono font-bold text-xs transition-all flex items-center justify-center gap-1 border ${
                                    value
                                      ? 'bg-app-raised border-line text-ink hover:bg-accent-soft hover:border-accent hover:text-accent shadow-sm'
                                      : 'bg-app-surface border-dashed border-line text-ink-faint hover:bg-accent-soft hover:border-accent hover:text-accent'
                                  }`}
                                  title={value ? `Clique para tratar ${SLOT_LABELS[slotKey]} (${value})` : `Clique para incluir ${SLOT_LABELS[slotKey]}`}
                                >
                                  <span>{value || '--:--'}</span>
                                  <svg className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                  </svg>
                                </button>
                              ) : (
                                <span className="font-mono text-ink-faint">--:--</span>
                              )}
                            </td>
                          );
                        })}

                        <td className="py-3 px-3 text-center font-mono font-bold text-ink tabular-nums">
                          {day.totalWorkedMinutes > 0
                            ? `${String(Math.floor(day.totalWorkedMinutes / 60)).padStart(2, '0')}:${String(day.totalWorkedMinutes % 60).padStart(2, '0')}`
                            : '00:00'}
                        </td>
                        <td className="py-3 px-3 text-center font-mono font-bold tabular-nums">
                          {day.isWeekend ? (
                            <span className="text-ink-faint">00:00</span>
                          ) : (
                            <span className={day.balanceMinutes >= 0 ? 'text-ok' : 'text-crit'}>
                              {formatMinutesToHHMM(day.balanceMinutes)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                            badge.variant === 'success' ? 'bg-ok-soft text-ok border border-ok/20' :
                            badge.variant === 'warning' ? 'bg-warn-soft text-warn border border-warn/20' :
                            badge.variant === 'danger' ? 'bg-crit-soft text-crit border border-crit/20' :
                            badge.variant === 'info' ? 'bg-accent-soft text-accent border border-accent/20' :
                            'bg-app-raised text-ink-muted border border-line'
                          }`}>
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
                                  className="px-2 py-1 bg-ok text-white rounded text-[11px] font-bold hover:opacity-90 shadow-sm"
                                  title="Aprovar Tratamento"
                                >
                                  Aprovar
                                </button>
                                <button
                                  onClick={() => handleQuickReviewAdjustment(day.adjustmentId!, 'REJECTED')}
                                  className="px-2 py-1 bg-crit text-white rounded text-[11px] font-bold hover:opacity-90 shadow-sm"
                                  title="Recusar Tratamento"
                                >
                                  Recusar
                                </button>
                              </>
                            )}

                            {/* Botão de Tratamento de Ponto */}
                            {!day.isWeekend && (
                              <button
                                onClick={() => handleOpenModalForSlot(day, 'ENTRADA_1', day.entrada1)}
                                className={`px-2.5 py-1 rounded text-xs font-bold border transition-all ${
                                  isManagerOrAdmin
                                    ? 'bg-nav-bg text-white hover:bg-nav-active border-nav-line shadow-sm'
                                    : day.status === 'PENDING_ADJUSTMENT'
                                    ? 'bg-app-raised text-ink-faint border-line cursor-not-allowed'
                                    : 'bg-accent text-accent-on hover:bg-accent-hover border-transparent'
                                }`}
                              >
                                {isManagerOrAdmin
                                  ? 'Tratar Ponto'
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

        {/* MODAL DE TRATAMENTO DE PONTO (CONFORMIDADE PORTARIA 671) */}
        {isModalOpen && selectedDayForAdjustment && (
          <div className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-app-surface border border-line w-full max-w-md rounded-2xl shadow-lg overflow-hidden p-6 space-y-4 text-ink">
              
              {/* CABEÇALHO DO MODAL */}
              <div className="flex justify-between items-center pb-3 border-b border-line">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-accent bg-accent-soft px-2 py-0.5 rounded border border-accent/20">
                    Portaria 671/MTP - {SLOT_LABELS[formData.slot]}
                  </span>
                  <h3 className="text-base font-bold text-ink mt-1 flex items-center gap-2">
                    Tratamento de Ponto Eletrônico
                  </h3>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Colaborador: <strong className="text-ink">{selectedEmployeeProfile?.fullName}</strong> | 
                    Data: <strong className="text-ink">{selectedDayForAdjustment.date}</strong>
                  </p>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-ink-faint hover:text-ink text-sm p-1 rounded hover:bg-app-raised"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmitAdjustment} className="space-y-4">
                
                {/* CAMPO DE HORÁRIO TRATADO (SEM PADRÃO HARDCODED) */}
                <div className="bg-app-raised p-4 rounded-xl border border-line space-y-2">
                  <label className="block text-xs font-bold text-ink text-center uppercase">
                    Informe / Altere a Hora de {SLOT_LABELS[formData.slot]}
                  </label>
                  <input
                    type="time"
                    required
                    autoFocus
                    value={formData.targetTime}
                    onChange={(e) => setFormData({ ...formData, targetTime: e.target.value })}
                    className="w-full text-center text-2xl font-mono font-extrabold text-ink bg-app-surface border border-line rounded p-3 focus:outline-none focus:border-accent shadow-inner"
                  />
                  <span className="text-[11px] text-ink-muted block text-center">
                    Insira as horas e minutos exatos para o tratamento legal desta marcação.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Motivo / Tipo de Tratamento *</label>
                  <select
                    value={formData.adjustmentType}
                    onChange={(e) => setFormData({ ...formData, adjustmentType: e.target.value as AdjustmentType })}
                    className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="ESQUECIMENTO_PONTO">Esquecimento de Marcação</option>
                    <option value="ATESTADO_MEDICO">Atestado Médico / Licença</option>
                    <option value="SOLICITACAO_FOLGA">Solicitação de Folga / Abono</option>
                    <option value="ERRO_SISTEMA">Erro de Leitor / App</option>
                    <option value="OUTROS">Outros</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">
                    Justificativa Exigida pela Portaria 671 *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={formData.justificativa}
                    onChange={(e) => setFormData({ ...formData, justificativa: e.target.value })}
                    placeholder="Descreva a justificativa legal detalhada do tratamento..."
                    className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                  />
                </div>

                {/* Opção exclusiva para Gestor / RH Admin */}
                {isManagerOrAdmin && (
                  <div className="p-3 bg-app-raised border border-line rounded flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="approveImmediately"
                      checked={formData.approveImmediately}
                      onChange={(e) => setFormData({ ...formData, approveImmediately: e.target.checked })}
                      className="w-4 h-4 text-accent rounded focus:ring-accent cursor-pointer"
                    />
                    <label htmlFor="approveImmediately" className="text-xs font-bold text-ink cursor-pointer">
                      Aprovar e atualizar este horário no espelho imediatamente
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-ink mb-1">Anexar Comprovante / Atestado (Opcional)</label>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setFormData({ ...formData, file: e.target.files?.[0] || null })}
                    className="w-full bg-app-raised border border-line rounded p-2 text-xs text-ink-muted"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-line">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded text-xs font-semibold text-ink-muted hover:bg-app-raised"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm"
                  >
                    {isSubmitting
                      ? 'Processando...'
                      : isManagerOrAdmin && formData.approveImmediately
                      ? 'Salvar e Gravar'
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
