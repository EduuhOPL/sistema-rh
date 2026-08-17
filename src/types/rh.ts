// ==============================================================================
// TIPOS E INTERFACES CENTRALIZADAS DO SISTEMA CORERH
// ==============================================================================

export type UserRole = 'COLABORADOR' | 'GESTOR' | 'RH_ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  cargo: string;
  departamento: string;
  gestorId?: string | null;
  avatarUrl?: string;
  cpf?: string;
  dataAdmissao?: string;
}

export type TimeLogType = 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA';

export interface TimeLog {
  id: string;
  user_id: string;
  timestamp: string;
  type: TimeLogType;
  latitude?: number | null;
  longitude?: number | null;
  ip_address?: string | null;
  device_info?: string | null;
  created_at: string;
}

export type AdjustmentType =
  | 'ESQUECIMENTO_PONTO'
  | 'ATESTADO_MEDICO'
  | 'SOLICITACAO_FOLGA'
  | 'ERRO_SISTEMA'
  | 'OUTROS';

export type AdjustmentStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface TimeAdjustment {
  id: string;
  user_id: string;
  userName?: string;
  userRole?: string;
  time_log_id?: string | null;
  adjustment_type: AdjustmentType;
  status: AdjustmentStatus;
  target_date: string;
  target_time?: string | null;
  justificativa: string;
  comprovante_url?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  review_comment?: string | null;
  created_at: string;
}

export type DocumentType =
  | 'RG'
  | 'CPF'
  | 'CNH'
  | 'COMPROVANTE_RESIDENCIA'
  | 'DIPLOMA'
  | 'CONTRATO_TRABALHO'
  | 'ATESTADO_MEDICO'
  | 'OUTROS';

export type DocumentValidationStatus = 'PENDENTE' | 'VALIDADO' | 'REJEITADO';

export interface HRDocument {
  id: string;
  user_id: string;
  doc_type: DocumentType;
  title: string;
  file_url: string;
  status: DocumentValidationStatus;
  rejection_reason?: string | null;
  validated_by?: string | null;
  validated_at?: string | null;
  created_at: string;
}

export interface DepartmentMetric {
  department: string;
  headcount: number;
  avgSalary: number;
  overtimeHours: number;
  absenteeismRate: number;
}

export interface TurnoverTrend {
  month: string;
  admissions: number;
  dismissals: number;
  turnoverRate: number;
}

export interface TrainingModule {
  id: string;
  training_id: string;
  title: string;
  video_url?: string;
  pdf_url?: string;
  quiz_json?: {
    question: string;
    options: string[];
    correctAnswerIndex: number;
  }[];
  order_index: number;
}

export interface Training {
  id: string;
  title: string;
  description: string;
  category: string;
  workload_hours: number;
  modulesCount?: number;
  progressPercent?: number;
  isCompleted?: boolean;
}

export interface Evaluation {
  id: string;
  cycle_name: string;
  evaluator_id: string;
  evaluated_id: string;
  evaluation_type: 'AUTOAVALIACAO' | 'GESTOR' | '360';
  score_performance: number; // 1.0 a 5.0
  score_potential: number;   // 1.0 a 5.0
  comments?: string;
  created_at: string;
}

export interface PdiGoal {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  due_date: string;
  status: 'NAO_INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';
  created_at: string;
}

export interface ClimateSurveyResponse {
  id: string;
  enps_score: number;
  mood_type: 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED';
  department: string;
  feedback_text?: string;
  created_at: string;
}
