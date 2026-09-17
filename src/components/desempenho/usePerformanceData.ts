import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { sendNotificationEmail, emailLayout } from '../../lib/notifications/sendEmail';
import { useAuth } from '../../context/AuthContext';

const EVALUATION_TYPE_LABELS: Record<string, string> = {
  AUTOAVALIACAO: 'Autoavaliação',
  GESTOR: 'Avaliação do Gestor',
  '360': 'Avaliação 360°',
};

export interface NineBoxEmployee {
  id: string;
  name: string;
  role: string;
  boxId: number | null; // null = sem avaliação registrada ainda
}

interface RawEvaluation {
  evaluated_id: string;
  score_performance: number;
  score_potential: number;
  created_at: string;
}

function scoreTier(score: number): 'low' | 'medium' | 'high' {
  const rounded = Math.round(score);
  if (rounded <= 2) return 'low';
  if (rounded === 3) return 'medium';
  return 'high';
}

const TIER_TO_BOX: Record<string, number> = {
  'high-low': 1,
  'high-medium': 2,
  'high-high': 3,
  'medium-low': 4,
  'medium-medium': 5,
  'medium-high': 6,
  'low-low': 7,
  'low-medium': 8,
  'low-high': 9,
};

// Ponto médio de cada tier, usado ao mover um colaborador manualmente entre quadrantes
const BOX_TO_SCORES: Record<number, { performance: number; potential: number }> = {
  1: { performance: 1.5, potential: 4.5 },
  2: { performance: 3, potential: 4.5 },
  3: { performance: 4.5, potential: 4.5 },
  4: { performance: 1.5, potential: 3 },
  5: { performance: 3, potential: 3 },
  6: { performance: 4.5, potential: 3 },
  7: { performance: 1.5, potential: 1.5 },
  8: { performance: 3, potential: 1.5 },
  9: { performance: 4.5, potential: 1.5 },
};

async function fetchNineBoxEmployees(): Promise<NineBoxEmployee[]> {
  if (!isSupabaseConfigured) return [];

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, full_name, cargo')
    .eq('is_active', true)
    .eq('is_platform_owner', false);
  if (error) throw error;

  const { data: evaluations, error: evalError } = await supabase
    .from('evaluations')
    .select('evaluated_id, score_performance, score_potential, created_at')
    .order('created_at', { ascending: false });
  if (evalError) throw evalError;

  const latestByEmployee = new Map<string, RawEvaluation>();
  (evaluations ?? []).forEach((row: any) => {
    if (!latestByEmployee.has(row.evaluated_id)) {
      latestByEmployee.set(row.evaluated_id, row);
    }
  });

  return (profiles ?? []).map((p: any) => {
    const latest = latestByEmployee.get(p.id);
    const boxId = latest
      ? TIER_TO_BOX[`${scoreTier(latest.score_potential)}-${scoreTier(latest.score_performance)}`]
      : null;

    return { id: p.id, name: p.full_name, role: p.cargo, boxId };
  });
}

export function useNineBoxData() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<NineBoxEmployee[]>({
    queryKey: ['nine-box-employees'],
    queryFn: fetchNineBoxEmployees,
  });

  const moveMutation = useMutation({
    mutationFn: async ({ employeeId, boxId }: { employeeId: string; boxId: number }) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const scores = BOX_TO_SCORES[boxId];
      const { error } = await supabase.from('evaluations').insert({
        company_id: profile.companyId,
        cycle_name: 'Ajuste manual da Matriz 9-Box',
        evaluator_id: profile?.id,
        evaluated_id: employeeId,
        evaluation_type: 'GESTOR',
        score_performance: scores.performance,
        score_potential: scores.potential,
      });
      if (error) throw error;
    },
    onSuccess: (_data, { employeeId, boxId }) => {
      queryClient.setQueryData<NineBoxEmployee[]>(['nine-box-employees'], (old) =>
        (old ?? []).map((e) => (e.id === employeeId ? { ...e, boxId } : e))
      );
    },
  });

  return {
    employees: data ?? [],
    loading: isLoading,
    moveEmployee: (employeeId: string, boxId: number) => moveMutation.mutateAsync({ employeeId, boxId }),
  };
}

export interface NewEvaluationInput {
  cycleName: string;
  evaluationType: 'AUTOAVALIACAO' | 'GESTOR' | '360';
  evaluatedId: string;
  performance: number;
  potential: number;
  comments: string;
  notifyEmployee?: boolean;
}

export function useSubmitEvaluation() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (input: NewEvaluationInput) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { error } = await supabase.from('evaluations').insert({
        company_id: profile.companyId,
        cycle_name: input.cycleName,
        evaluator_id: profile?.id,
        evaluated_id: input.evaluatedId,
        evaluation_type: input.evaluationType,
        score_performance: input.performance,
        score_potential: input.potential,
        comments: input.comments,
      });
      if (error) throw error;

      if (input.notifyEmployee) {
        const { data: employee } = await supabase
          .from('profiles')
          .select('email, full_name')
          .eq('id', input.evaluatedId)
          .single();

        if (employee?.email) {
          await sendNotificationEmail(
            employee.email,
            'Nova avaliação de desempenho registrada',
            emailLayout(
              'Nova Avaliação de Desempenho',
              `<p>Olá, ${employee.full_name}!</p>
               <p>Uma nova avaliação (${EVALUATION_TYPE_LABELS[input.evaluationType] ?? input.evaluationType}) foi registrada no ciclo <strong>${input.cycleName}</strong>.</p>
               <p><strong>Desempenho:</strong> ${input.performance}/5 &bull; <strong>Potencial:</strong> ${input.potential}/5</p>
               <p><strong>Parecer:</strong> ${input.comments}</p>`
            )
          );
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nine-box-employees'] });
    },
  });

  return { submitEvaluation: mutation.mutateAsync };
}
