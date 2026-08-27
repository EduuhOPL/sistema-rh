import React from 'react';
import { m } from 'motion/react';
import { Badge, Button, HoldToConfirm } from '../ui';
import { Check, FileText, X } from 'lucide-react';
import { TimeAdjustment } from '../../types/rh';
import { ADJUSTMENT_TYPE_LABELS, STATUS_BADGE_VARIANTS } from './constants';

interface ApprovalCardProps {
  item: TimeAdjustment;
  onApprove: (item: TimeAdjustment) => void;
  onReject: (item: TimeAdjustment) => void;
  onViewDocument: (url: string) => void;
}

export const ApprovalCard: React.FC<ApprovalCardProps> = ({
  item,
  onApprove,
  onReject,
  onViewDocument,
}) => {
  const statusBadge = STATUS_BADGE_VARIANTS[item.status];
  const typeLabel = ADJUSTMENT_TYPE_LABELS[item.adjustment_type] || 'Outros';
  const isPending = item.status === 'PENDING';

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* CAMADA DE FUNDO REVELADA DURANTE O ARRASTO MOBILE (> 96px à direita / < -96px à esquerda) */}
      {isPending && (
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl flex items-center justify-between select-none pointer-events-none"
        >
          <div className="h-full w-1/2 bg-ok-soft text-ok font-bold text-xs flex items-center justify-start pl-6 gap-2 rounded-l-2xl border-l-4 border-ok">
            <Check className="w-5 h-5" />
            <span>Deslize para Aprovar</span>
          </div>

          <div className="h-full w-1/2 bg-crit-soft text-crit font-bold text-xs flex items-center justify-end pr-6 gap-2 rounded-r-2xl border-r-4 border-crit">
            <span>Deslize para Recusar</span>
            <X className="w-5 h-5" />
          </div>
        </div>
      )}

      {/* CARTÃO INTERATIVO COM DRAG="X" NO MOBILE */}
      <m.div
        drag={isPending ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.65}
        onDragEnd={(_, info) => {
          if (!isPending) return;
          if (info.offset.x > 96) {
            onApprove(item);
          } else if (info.offset.x < -96) {
            onReject(item);
          }
        }}
        className="relative z-10 bg-app-surface border border-line rounded-2xl p-4 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Informações do Colaborador */}
          <div className="flex items-start gap-3 min-w-[220px]">
            <div className="w-10 h-10 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-sm flex-shrink-0">
              {item.userName?.charAt(0) || '?'}
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-ink truncate">{item.userName}</h3>
              <p className="text-[11px] text-ink-muted truncate">{item.userRole}</p>
              {item.userDepartamento && (
                <span className="inline-block mt-0.5 text-[10px] font-semibold text-ink-faint bg-app-raised px-1.5 py-0.5 rounded border border-line">
                  {item.userDepartamento}
                </span>
              )}
            </div>
          </div>

          {/* Detalhes do Ajuste e Justificativa */}
          <div className="flex-1 space-y-2 border-t lg:border-t-0 lg:border-l border-line pt-3 lg:pt-0 lg:pl-4 w-full">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral" size="sm">
                {typeLabel}
              </Badge>
              <span className="text-xs font-mono font-bold text-ink bg-app-raised px-2 py-0.5 rounded border border-line tabular-nums">
                {item.target_date} {item.target_time ? `às ${item.target_time}` : ''}
              </span>
              <div className="ml-auto">
                <Badge variant={statusBadge.variant} size="sm">
                  {statusBadge.label}
                </Badge>
              </div>
            </div>

            <p className="text-xs text-ink bg-app-raised p-2.5 rounded border border-line">
              "{item.justificativa}"
            </p>

            {item.comprovante_url && (
              <button
                onClick={() => onViewDocument(item.comprovante_url!)}
                className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Ver Atestado / Comprovante Anexo</span>
              </button>
            )}

            {item.review_comment && (
              <p className="text-[11px] text-ink-muted italic font-sans">
                Parecer do Gestor: "{item.review_comment}"
              </p>
            )}
          </div>

          {/* Ações Rápidas (Desktop, Teclado & Leitor de Tela) */}
          <div className="flex items-center gap-2 border-t lg:border-t-0 pt-3 lg:pt-0 w-full lg:w-auto justify-end flex-shrink-0">
            {isPending ? (
              <>
                <HoldToConfirm
                  variant="danger"
                  size="sm"
                  label="Recusar"
                  confirmingLabel="Recusando..."
                  doneLabel="Recusado"
                  onConfirm={() => onReject(item)}
                />
                <Button
                  variant="success"
                  size="sm"
                  onClick={() => onApprove(item)}
                >
                  Aprovar
                </Button>
              </>
            ) : (
              <span className="text-xs text-ink-faint font-mono italic">
                Processado por {item.reviewed_by || 'Gestor'}
              </span>
            )}
          </div>
        </div>
      </m.div>
    </div>
  );
};
