import { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { UserProfile } from '../../context/AuthContext';
import { ClockSlotType, DayTimesheet, SingleTimeAdjustmentFormData } from './types';
import { SLOT_LABELS, SLOT_LOG_TYPES } from './constants';

interface UseAdjustmentModalArgs {
  profile: UserProfile | null;
  selectedEmployeeId: string;
  selectedEmployeeProfile: UserProfile | null;
  isManagerOrAdmin: boolean;
  onSaved: () => Promise<void>;
}

export function useAdjustmentModal({
  profile,
  selectedEmployeeId,
  selectedEmployeeProfile,
  isManagerOrAdmin,
  onSaved,
}: UseAdjustmentModalArgs) {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedDay, setSelectedDay] = useState<DayTimesheet | null>(null);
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

  const openForSlot = (day: DayTimesheet, slot: ClockSlotType = 'ENTRADA_1', existingTime?: string) => {
    setSelectedDay(day);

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

  const close = () => setIsModalOpen(false);

  const submit = async (e: React.FormEvent): Promise<{ ok: boolean; message: string }> => {
    e.preventDefault();
    const targetUserId = selectedEmployeeId || profile?.id;
    if (!profile || !targetUserId || !selectedDay) {
      return { ok: false, message: 'Sessão inválida.' };
    }

    if (!formData.targetTime.trim()) {
      return { ok: false, message: 'Por favor, informe o horário específico desejado (ex: 08:30).' };
    }

    setIsSubmitting(true);
    let comprovanteUrl: string | null = null;

    try {
      // Step A: Upload de comprovante se houver
      if (formData.file && isSupabaseConfigured) {
        const fileExt = formData.file.name.split('.').pop();
        const fileName = `atestado_${targetUserId}_${Date.now()}.${fileExt}`;
        const filePath = `atestados/${fileName}`;

        const { error: uploadError } = await supabase.storage.from('documents').upload(filePath, formData.file);

        if (uploadError) {
          console.warn('Bucket de storage indisponível, usando fallback local:', uploadError);
        } else {
          const { data: publicUrlData } = supabase.storage.from('documents').getPublicUrl(filePath);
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
        review_comment: isApprovedByManager
          ? `Tratamento do horário ${formData.targetTime} aprovado por ${profile.fullName}`
          : null,
      };

      if (isSupabaseConfigured) {
        // Garantia de perfil em public.profiles
        await supabase.from('profiles').upsert(
          [
            {
              id: targetUserId,
              full_name: selectedEmployeeProfile?.fullName || 'Colaborador',
              email: selectedEmployeeProfile?.email || 'colaborador@rh.com',
              cargo: selectedEmployeeProfile?.cargo || 'Colaborador',
              departamento: selectedEmployeeProfile?.departamento || 'Geral',
              role: selectedEmployeeProfile?.role || 'COLABORADOR',
            },
          ],
          { onConflict: 'id' }
        );

        const { error } = await supabase.from('time_adjustments').insert([payload]);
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
      await onSaved();
      setIsModalOpen(false);

      return {
        ok: true,
        message: isApprovedByManager
          ? `Horário (${formData.targetTime}) do dia ${formData.date} tratado e registrado com sucesso!`
          : `Solicitação de tratamento para o horário ${formData.targetTime} enviada com sucesso!`,
      };
    } catch (err: any) {
      return { ok: false, message: err.message || 'Erro ao enviar solicitação de tratamento.' };
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isModalOpen,
    selectedDay,
    formData,
    setFormData,
    isSubmitting,
    openForSlot,
    close,
    submit,
  };
}
