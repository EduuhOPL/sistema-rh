import React from 'react';
import { AnimatePresence, m } from 'motion/react';
import { Button } from '../ui';
import { Undo2 } from 'lucide-react';
import { PendingUndoAction } from './useUndoQueue';

interface UndoBannerProps {
  pendingUndos: PendingUndoAction[];
  onUndo: (id: string) => void;
}

export const UndoBanner: React.FC<UndoBannerProps> = ({ pendingUndos, onUndo }) => (
  <AnimatePresence>
    {pendingUndos.map((undoItem) => (
      <m.div
        key={`undo-${undoItem.id}`}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.2 }}
        className="p-3.5 bg-nav-bg text-white border border-nav-line rounded-xl shadow-lg flex items-center justify-between gap-4 animate-fadeIn"
      >
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-warn animate-ping" />
          <span className="text-xs">
            Solicitação de <strong>{undoItem.item.userName}</strong> marcada como{' '}
            <strong className={undoItem.action === 'APPROVED' ? 'text-ok' : 'text-crit'}>
              {undoItem.action === 'APPROVED' ? 'Aprovada' : 'Recusada'}
            </strong>
            . Persistindo em ~5s...
          </span>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onUndo(undoItem.id)}
          leftIcon={<Undo2 className="w-3.5 h-3.5 text-warn" />}
          className="bg-nav-active border-nav-line text-white hover:bg-nav-active/80 text-xs"
        >
          Desfazer
        </Button>
      </m.div>
    ))}
  </AnimatePresence>
);
