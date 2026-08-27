import { AdjustmentStatus, AdjustmentType } from '../../types/rh';

export const ADJUSTMENT_TYPE_LABELS: Record<AdjustmentType, string> = {
  ESQUECIMENTO_PONTO: 'Esquecimento de Ponto',
  ATESTADO_MEDICO: 'Atestado Médico',
  SOLICITACAO_FOLGA: 'Solicitação de Folga',
  ERRO_SISTEMA: 'Erro de Dispositivo',
  OUTROS: 'Outros Ajustes',
};

export const STATUS_BADGE_VARIANTS: Record<AdjustmentStatus, { label: string; variant: 'warning' | 'success' | 'danger' }> = {
  PENDING: { label: 'Pendente', variant: 'warning' },
  APPROVED: { label: 'Aprovado', variant: 'success' },
  REJECTED: { label: 'Recusado', variant: 'danger' },
};
