import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TimeAdjustment, AdjustmentStatus } from '../types/rh';

const MOCK_ADJUSTMENTS: TimeAdjustment[] = [
  {
    id: 'adj-001',
    user_id: 'usr-colab-101',
    userName: 'Eduardo Souza',
    userRole: 'Engenheiro de Software Sênior',
    userDepartamento: 'Tecnologia',
    adjustment_type: 'ESQUECIMENTO_PONTO',
    status: 'PENDING',
    target_date: '2026-08-12',
    target_time: '18:05:00',
    justificativa: 'Esqueci de registrar a saída do expediente pois precisei sair às pressas para um atendimento médico.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: 'adj-002',
    user_id: 'usr-colab-102',
    userName: 'Ana Paula Rocha',
    userRole: 'Analista de RH Pleno',
    userDepartamento: 'Recursos Humanos',
    adjustment_type: 'ATESTADO_MEDICO',
    status: 'PENDING',
    target_date: '2026-08-11',
    target_time: null,
    justificativa: 'Atestado médico de 1 dia relativo a consulta dermatológica acompanhado de comprovante.',
    comprovante_url: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=600',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    id: 'adj-003',
    user_id: 'usr-colab-103',
    userName: 'Lucas Fernandes',
    userRole: 'Designer UX/UI',
    userDepartamento: 'Produto & Design',
    adjustment_type: 'SOLICITACAO_FOLGA',
    status: 'PENDING',
    target_date: '2026-08-20',
    target_time: null,
    justificativa: 'Solicitação de folga compensatória referente ao banco de horas acumulado no projeto LaunchPad.',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

export function useApprovals() {
  const [adjustments, setAdjustments] = useState<TimeAdjustment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAdjustments = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (isSupabaseConfigured) {
      try {
        const { data, error: err } = await supabase
          .from('time_adjustments')
          .select('*, profiles(full_name, cargo, departamento)')
          .order('created_at', { ascending: false });

        if (err) throw err;

        if (data) {
          const mapped: TimeAdjustment[] = data.map((item: any) => ({
            id: item.id,
            user_id: item.user_id,
            userName: item.profiles?.full_name || 'Colaborador',
            userRole: item.profiles?.cargo || 'Colaborador',
            userDepartamento: item.profiles?.departamento || 'Geral',
            time_log_id: item.time_log_id,
            adjustment_type: item.adjustment_type,
            status: item.status,
            target_date: item.target_date,
            target_time: item.target_time,
            justificativa: item.justificativa,
            comprovante_url: item.comprovante_url,
            reviewed_by: item.reviewed_by,
            reviewed_at: item.reviewed_at,
            review_comment: item.review_comment,
            created_at: item.created_at,
          }));
          setAdjustments(mapped);
        }
      } catch (err: any) {
        console.warn('Fallback MOCK para aprovações:', err.message);
        setAdjustments(MOCK_ADJUSTMENTS);
      }
    } else {
      setAdjustments(MOCK_ADJUSTMENTS);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAdjustments();
  }, [fetchAdjustments]);

  const updateStatus = async (
    id: string,
    newStatus: AdjustmentStatus,
    reviewerId?: string,
    comment?: string
  ): Promise<boolean> => {
    if (isSupabaseConfigured) {
      try {
        const { error: err } = await supabase
          .from('time_adjustments')
          .update({
            status: newStatus,
            reviewed_by: reviewerId || null,
            reviewed_at: new Date().toISOString(),
            review_comment: comment || null,
          })
          .eq('id', id);

        if (err) throw err;
      } catch (err: any) {
        console.error('Erro ao atualizar ajuste no Supabase:', err);
        return false;
      }
    }

    setAdjustments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: newStatus,
              review_comment: comment || item.review_comment,
              reviewed_at: new Date().toISOString(),
            }
          : item
      )
    );
    return true;
  };

  return { adjustments, loading, error, refresh: fetchAdjustments, updateStatus };
}
