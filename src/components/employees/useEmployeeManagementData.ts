import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { fetchAllRows } from '../../lib/supabasePaging';
import { useAuth } from '../../context/AuthContext';

export type FeedbackCategory = 'POSITIVO' | 'DESENVOLVIMENTO' | 'ATENCAO' | 'GERAL';

export interface EmployeeRow {
  id: string;
  fullName: string;
  email: string;
  cargo: string;
  departamento: string;
  admissionDate: string | null;
  gestorName: string | null;
}

export interface EmployeeFeedback {
  id: string;
  category: FeedbackCategory;
  content: string;
  createdAt: string;
  authorId: string;
  authorName: string;
}

export interface EmployeeFile {
  evaluations: { id: string; cycleName: string; performance: number; potential: number; comments: string; evaluatorName: string; createdAt: string }[];
  goals: { id: string; title: string; status: string; dueDate: string }[];
  feedbacks: EmployeeFeedback[];
}

async function fetchEmployees(): Promise<EmployeeRow[]> {
  if (!isSupabaseConfigured) return [];
  const data = await fetchAllRows<any>((from, to) =>
    supabase
      .from('profiles')
      .select('id, full_name, email, cargo, departamento, data_admissao, gestor_id')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('full_name')
      .order('id')
      .range(from, to),
  );
  // O nome do gestor vem da propria lista: o "embed" de perfil com perfil volta como lista vazia no PostgREST.
  const nameById = new Map<string, string>(data.map((p: any) => [p.id, p.full_name]));
  return data.map((p: any) => ({
    id: p.id,
    fullName: p.full_name,
    email: p.email ?? '',
    cargo: p.cargo ?? '',
    departamento: p.departamento ?? '',
    admissionDate: p.data_admissao ?? null,
    gestorName: (p.gestor_id && nameById.get(p.gestor_id)) || null,
  }));
}

async function fetchEmployeeFile(employeeId: string): Promise<EmployeeFile> {
  const [evals, goals, feedbacks] = await Promise.all([
    supabase
      .from('evaluations')
      .select('id, cycle_name, score_performance, score_potential, comments, created_at, evaluator:profiles!evaluator_id(full_name)')
      .eq('evaluated_id', employeeId)
      .order('created_at', { ascending: false }),
    supabase.from('pdi_goals').select('id, title, status, due_date').eq('user_id', employeeId).order('due_date'),
    supabase
      .from('employee_feedbacks')
      .select('id, category, content, created_at, author_id, author:profiles!author_id(full_name)')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false }),
  ]);
  const failure = evals.error ?? goals.error ?? feedbacks.error;
  if (failure) throw failure;

  return {
    evaluations: (evals.data ?? []).map((e: any) => ({
      id: e.id,
      cycleName: e.cycle_name,
      performance: Number(e.score_performance),
      potential: Number(e.score_potential),
      comments: e.comments ?? '',
      evaluatorName: e.evaluator?.full_name ?? '—',
      createdAt: e.created_at,
    })),
    goals: (goals.data ?? []).map((g: any) => ({ id: g.id, title: g.title, status: g.status, dueDate: g.due_date })),
    feedbacks: (feedbacks.data ?? []).map((f: any) => ({
      id: f.id,
      category: f.category,
      content: f.content,
      createdAt: f.created_at,
      authorId: f.author_id,
      authorName: f.author?.full_name ?? '—',
    })),
  };
}

export function useEmployeeList() {
  return useQuery<EmployeeRow[]>({ queryKey: ['employee-management-list'], queryFn: fetchEmployees });
}

export function useEmployeeFile(employeeId: string) {
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const key = ['employee-management-file', employeeId];

  const fileQuery = useQuery<EmployeeFile>({ queryKey: key, queryFn: () => fetchEmployeeFile(employeeId) });

  const addFeedback = useMutation({
    mutationFn: async (input: { category: FeedbackCategory; content: string }) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');
      const { error } = await supabase.from('employee_feedbacks').insert({
        company_id: profile.companyId,
        employee_id: employeeId,
        author_id: profile.id,
        category: input.category,
        content: input.content,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const removeFeedback = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('employee_feedbacks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  return {
    file: fileQuery.data,
    loading: fileQuery.isLoading,
    error: fileQuery.error ? (fileQuery.error as Error).message : null,
    addFeedback: addFeedback.mutateAsync,
    removeFeedback: removeFeedback.mutateAsync,
  };
}
