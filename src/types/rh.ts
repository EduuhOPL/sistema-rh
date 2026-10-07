// ==============================================================================
// TIPOS E INTERFACES CENTRALIZADAS DO SISTEMA CORERH (ENTERPRISE MULTI-TENANT)
// ==============================================================================

export type UserRole = 'COLABORADOR' | 'GESTOR' | 'RH_ADMIN';

export interface Company {
  id: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  inscricao_estadual?: string;
  endereco: {
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
    uf: string;
    cep: string;
  };
  timezone: string;
  tolerance_minutes: number;
  geofence_enabled: boolean;
  geofence_radius_meters: number;
  geofence_lat?: number;
  geofence_lng?: number;
  is_active: boolean;
  created_at: string;
}

export interface UserProfile {
  id: string;
  company_id?: string;
  companyName?: string;
  email: string;
  fullName: string;
  role: UserRole;
  cargo: string;
  departamento: string;
  gestorId?: string | null;
  avatarUrl?: string;
  cpf?: string;
  dataAdmissao?: string;
  baseSalary?: number;
  dependentsCount?: number;
}

export type TimeLogType = 'ENTRADA' | 'PAUSA_INICIO' | 'PAUSA_FIM' | 'SAIDA';

export interface TimeLog {
  id: string;
  company_id?: string;
  user_id: string;
  timestamp: string;
  type: TimeLogType;
  latitude?: number | null;
  longitude?: number | null;
  ip_address?: string | null;
  device_info?: string | null;
  signature_hash?: string | null;
  previous_hash?: string | null;
  client_timestamp?: string | null;
  submitted_offline?: boolean;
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
  company_id?: string;
  user_id: string;
  userName?: string;
  userRole?: string;
  userDepartamento?: string;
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
  company_id?: string;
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
  company_id?: string;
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
  company_id?: string;
  cycle_name: string;
  evaluator_id: string;
  evaluated_id: string;
  evaluation_type: 'AUTOAVALIACAO' | 'GESTOR' | '360';
  score_performance: number;
  score_potential: number;
  comments?: string;
  created_at: string;
}

export interface PdiGoal {
  id: string;
  company_id?: string;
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
  company_id?: string;
  enps_score: number;
  mood_type: 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED';
  department: string;
  feedback_text?: string;
  created_at: string;
}

// ----------------------------------------------------------------------------
// 1. RECRUTAMENTO & SELEÇÃO (ATS) E PORTAL DO CANDIDATO
// ----------------------------------------------------------------------------
export type JobOpeningStatus = 'DRAFT' | 'OPEN' | 'PAUSED' | 'CLOSED' | 'CANCELLED';
export type CandidateStage =
  | 'INSCRITO'
  | 'TRIAGEM_CV'
  | 'ENTREVISTA_RH'
  | 'TESTE_TECNICO'
  | 'ENTREVISTA_GESTOR'
  | 'PROPOSTA'
  | 'CONTRATADO'
  | 'DESQUALIFICADO';
export type EmploymentType = 'CLT' | 'PJ' | 'ESTAGIO' | 'TEMPORARIO' | 'JOVEM_APRENDIZ';
export type WorkModality = 'PRESENCIAL' | 'HIBRIDO' | 'REMOTO';

export interface JobOpening {
  id: string;
  company_id?: string;
  title: string;
  department: string;
  employment_type: EmploymentType;
  modality: WorkModality;
  location: string;
  salary_min?: number;
  salary_max?: number;
  description: string;
  requirements: string;
  benefits_summary?: string;
  openings_count: number;
  status: JobOpeningStatus;
  created_at: string;
  applicants_count?: number;
}

export interface CandidateApplication {
  id: string;
  company_id?: string;
  job_id: string;
  job_title?: string;
  candidate_name: string;
  candidate_email: string;
  candidate_phone?: string;
  linkedin_url?: string;
  resume_url?: string;
  current_stage: CandidateStage;
  rating_score: number;
  salary_expectation?: number;
  notes?: string;
  interview_scheduled_at?: string;
  created_at: string;
}

// ----------------------------------------------------------------------------
// 2. PLANO DE CARREIRA, COMPETÊNCIAS E SUCESSÃO
// ----------------------------------------------------------------------------
export type ReadinessLevel = 'PRONTO_AGORA' | '1_A_2_ANOS' | '3_MAIS_ANOS' | 'EM_EMERGENCIA';

export interface CareerTrackLevel {
  id: string;
  track_name: string;
  level_order: number;
  role_title: string;
  salary_range_min: number;
  salary_range_max: number;
  description?: string;
  required_competencies: { name: string; requiredLevel: number }[];
}

export interface Competency {
  id: string;
  name: string;
  category: 'Técnica' | 'Liderança' | 'Comportamental';
  description?: string;
}

export interface EmployeeCompetency {
  id: string;
  user_id: string;
  competency_id: string;
  competency_name: string;
  category: string;
  proficiency_level: number; // 1 a 5
  assessed_at: string;
}

export interface SuccessionPlan {
  id: string;
  key_role_title: string;
  current_incumbent_name?: string;
  successor_id: string;
  successor_name: string;
  successor_cargo: string;
  successor_avatar?: string;
  readiness: ReadinessLevel;
  gap_analysis: string;
  development_actions: string;
}

// ----------------------------------------------------------------------------
// 3. GESTÃO DE BENEFÍCIOS CORPORATIVOS
// ----------------------------------------------------------------------------
export type BenefitCategory =
  | 'TRANSPORTE'
  | 'ALIMENTACAO_REFEICAO'
  | 'SAUDE'
  | 'ODONTOLOGICO'
  | 'BEM_ESTAR'
  | 'SEGURO_VIDA'
  | 'OUTROS';

export interface BenefitItem {
  id: string;
  company_id?: string;
  name: string;
  category: BenefitCategory;
  provider_name: string;
  cost_company: number;
  cost_employee: number;
  employee_discount_percentage?: number;
  description?: string;
  is_active: boolean;
  enrolled_count?: number;
}

export interface EmployeeBenefit {
  id: string;
  user_id: string;
  benefit_id: string;
  benefit_name: string;
  provider_name: string;
  category: BenefitCategory;
  monthly_allowance?: number;
  cost_company: number;
  cost_employee: number;
  status: 'PENDENTE' | 'ATIVO' | 'RECUSADO' | 'SUSPENSO';
  opt_in_date: string;
}

// ----------------------------------------------------------------------------
// 4. FOLHA DE PAGAMENTO (PAYROLL) & ESOCIAL
// ----------------------------------------------------------------------------
export type PayslipType =
  | 'FOLHA_MENSAL'
  | 'ADIANTAMENTO'
  | 'DECIMO_TERCEIRO_1'
  | 'DECIMO_TERCEIRO_2'
  | 'FERIAS'
  | 'RESCISAO';

export type PayslipItemType = 'PROVENTO' | 'DESCONTO' | 'INFORMATIVA';

export interface PayslipItem {
  rubric_code: string;
  description: string;
  item_type: PayslipItemType;
  reference_quantity?: number;
  amount: number;
}

export interface Payslip {
  id: string;
  company_id?: string;
  user_id: string;
  employee_name: string;
  employee_cpf: string;
  employee_cargo: string;
  employee_departamento: string;
  data_admissao?: string;
  reference_year: number;
  reference_month: number;
  base_salary: number;
  total_earnings: number;
  total_deductions: number;
  net_salary: number;
  inss_discount: number;
  irrf_discount: number;
  fgts_amount: number;
  fgts_base: number;
  inss_base: number;
  irrf_base: number;
  items: PayslipItem[];
  created_at: string;
}

export interface PayrollRun {
  id: string;
  company_id: string;
  reference_year: number;
  reference_month: number;
  run_type: PayslipType;
  status: 'DRAFT' | 'CALCULATED' | 'APPROVED' | 'CLOSED';
  total_gross: number;
  total_discounts: number;
  total_net: number;
  total_fgts: number;
  total_inss_patronal: number;
  employees_count: number;
  calculated_at?: string;
}

export interface ESocialEvent {
  id: string;
  company_id: string;
  event_type: 'S-1200' | 'S-1210' | 'S-2200' | 'S-2230' | 'S-2299';
  reference_period: string;
  user_name?: string;
  status: 'GERADO' | 'ENVIADO' | 'PROCESSADO_SUCESSO' | 'ERRO_VALIDACAO';
  receipt_number?: string;
  created_at: string;
}

// ----------------------------------------------------------------------------
// 5. DIVERSIDADE & INCLUSÃO (D&I) COM LGPD
// ----------------------------------------------------------------------------
export interface DiversityDemographics {
  id: string;
  user_id: string;
  gender_identity: string;
  sexual_orientation?: string;
  race_ethnicity: string;
  is_pcd: boolean;
  pcd_type?: string;
  consent_lgpd: boolean;
}

export interface DiversityMetricSummary {
  totalRespondents: number;
  genderDistribution: { category: string; count: number; percentage: number }[];
  raceDistribution: { category: string; count: number; percentage: number }[];
  pcdCount: number;
  pcdPercentage: number;
  femaleInLeadershipPercentage: number;
  blackInLeadershipPercentage: number;
  genderPayEquityRatio: number; // Ex: 0.98 = 98% de paridade
}

// ----------------------------------------------------------------------------
// MENSAGERIA ASSÍNCRONA E FILA DE BACKGROUND JOBS
// ----------------------------------------------------------------------------
export type JobType =
  | 'GENERATE_AEJ_REPORT'
  | 'EXPORT_BATCH_TIMESHEETS_PDF'
  | 'SEND_BULK_NOTIFICATIONS'
  | 'RECALCULATE_ANALYTICS_METRICS'
  | 'PROCESS_OCR_BATCH'
  | 'CALCULATE_PAYROLL_RUN'
  | 'GENERATE_ESOCIAL_BATCH';

export type JobStatus = 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface BackgroundJob {
  id: string;
  company_id: string;
  created_by?: string | null;
  job_type: JobType;
  status: JobStatus;
  priority: number;
  payload: Record<string, any>;
  result?: Record<string, any> | null;
  artifact_url?: string | null;
  error_message?: string | null;
  attempts: number;
  max_attempts: number;
  progress_percent: number;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

// ----------------------------------------------------------------------------
// MONITORAMENTO, OBSERVABILIDADE E LOGS ESTRUTURADOS
// ----------------------------------------------------------------------------
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export interface StructuredLog {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: string;
  traceId: string;
  tenantId?: string;
  userId?: string;
  action?: string;
  durationMs?: number;
  metadata?: Record<string, any>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}
