export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
}

export interface XAPIStatement {
  timestamp: string;
  actor: string;
  verb: 'experienced' | 'attempted' | 'answered' | 'passed' | 'failed' | 'completed';
  objectName: string;
  result?: { score?: number; success?: boolean; completion?: boolean };
}

export interface TrainingModule {
  id: string;
  title: string;
  videoUrl?: string;
  pdfUrl?: string;
  scormPackageUrl?: string; // Suporte a pacotes SCORM 1.2 / 2004
  quiz?: QuizQuestion[];
}

export interface TrainingTrack {
  id: string;
  title: string;
  description: string;
  category: string;
  workloadHours: number;
  isScormCompatible?: boolean;
  targetCompetencies?: string[]; // Ex: ["Segurança da Informação", "LGPD", "Liderança"]
  modules: TrainingModule[];
}

export interface UserTrainingProgress {
  trainingId: string;
  progressPercent: number;
  score?: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  completedAt?: string;
  certificateCode?: string;
}

export interface CertificateData {
  trainingTitle: string;
  studentName: string;
  workload: number;
  completedAt: string;
  code: string;
}

export interface NewTrainingFormData {
  title: string;
  description: string;
  category: string;
  workloadHours: number;
  videoUrl: string;
}

export type LMSTab = 'LEARNER' | 'COMPETENCIAS' | 'RH_ADMIN';
