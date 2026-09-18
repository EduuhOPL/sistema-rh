import { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { UserProfile } from '../../context/AuthContext';
import { ClockSlotType, DayTimesheet, SingleTimeAdjustmentFormData } from './types';
import { SLOT_LABELS } from './constants';
import { uploadHrDocument } from '../../lib/storage/hrDocuments';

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

    try {
      if (!profile.companyId) throw new Error('Não foi possível identificar sua empresa.');
      const slotName = SLOT_LABELS[formData.slot];

      // Comprovante: arquivo privado no bucket hr-documents (empresa/colaborador). Falha de envio
      // interrompe o tratamento em vez de gravar um link inexistente.
      let comprovantePath: string | null = null;
      if (formData.file && isSupabaseConfigured) {
        comprovantePath = await uploadHrDocument(profile.companyId, targetUserId, formData.file);
      }

      // Gestor, RH e dono ajustam (o proprio ponto ou o de outro colaborador) sem aceite: nasce aprovado.
      // Colaborador apenas solicita.
      const approvedNow = isManagerOrAdmin;

      const payload = {
        company_id: profile.companyId,
        user_id: targetUserId,
        adjustment_type: formData.adjustmentType,
        target_date: formData.date,
        target_time: formData.targetTime,
        slot: formData.slot,
        justificativa: `[${slotName}]: ${formData.justificativa}`,
        comprovante_url: comprovantePath,
        status: approvedNow ? 'APPROVED' : 'PENDING',
        reviewed_by: approvedNow ? profile.id : null,
        reviewed_at: approvedNow ? new Date().toISOString() : null,
        review_comment: approvedNow
          ? `Tratamento do horário ${formData.targetTime} aplicado diretamente por ${profile.fullName} (gestão/RH)`
          : null,
      };

      if (isSupabaseConfigured) {
        // O horario original em time_logs NAO e alterado: o espelho sobrepoe o horario tratado.
        const { error } = await supabase.from('time_adjustments').insert([payload]);
        if (error) throw new Error(error.message);
      } else {
        // Guardar localmente no MVP
        const localKey = `time_adjustments_${targetUserId}`;
        const savedAdj = JSON.parse(localStorage.getItem(localKey) || '[]');
        savedAdj.push({ id: `adj-${Date.now()}`, ...payload });
        localStorage.setItem(localKey, JSON.stringify(savedAdj));
      }

      // Step C: Recarregar dados do mês
      await onSaved();
      setIsModalOpen(false);

      return {
        ok: true,
        message: isManagerOrAdmin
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
