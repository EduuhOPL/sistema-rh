import { useEffect, useRef, useState } from 'react';
import { AdjustmentStatus, TimeAdjustment } from '../../types/rh';

export interface PendingUndoAction {
  id: string;
  item: TimeAdjustment;
  action: AdjustmentStatus;
  timeoutId: ReturnType<typeof setTimeout>;
  startTime: number;
}

const UNDO_WINDOW_MS = 5000;

/**
 * Fila de ações com janela de 5s para desfazer antes de persistir no banco.
 * O item fica "em espera" (some da lista principal) até o timer expirar e
 * `onCommit` ser chamado, ou até o usuário clicar em "Desfazer".
 */
export function useUndoQueue(onCommit: (item: TimeAdjustment, action: AdjustmentStatus) => void | Promise<void>) {
  const [pendingUndos, setPendingUndos] = useState<PendingUndoAction[]>([]);
  const pendingUndosRef = useRef<PendingUndoAction[]>([]);
  pendingUndosRef.current = pendingUndos;

  useEffect(() => {
    return () => {
      pendingUndosRef.current.forEach((u) => clearTimeout(u.timeoutId));
    };
  }, []);

  const trigger = (item: TimeAdjustment, action: AdjustmentStatus) => {
    const existing = pendingUndos.find((p) => p.id === item.id);
    if (existing) {
      clearTimeout(existing.timeoutId);
    }

    const timeoutId = setTimeout(() => {
      // Só sai da fila de "desfazer" depois que a persistência de fato
      // terminar — senão o card reaparece na lista antes da escrita no
      // banco ser confirmada.
      Promise.resolve(onCommit(item, action)).finally(() => {
        setPendingUndos((prev) => prev.filter((p) => p.id !== item.id));
      });
    }, UNDO_WINDOW_MS);

    setPendingUndos((prev) => [
      ...prev.filter((p) => p.id !== item.id),
      { id: item.id, item, action, timeoutId, startTime: Date.now() },
    ]);
  };

  const undo = (id: string): TimeAdjustment | null => {
    const target = pendingUndos.find((p) => p.id === id);
    if (!target) return null;
    clearTimeout(target.timeoutId);
    setPendingUndos((prev) => prev.filter((p) => p.id !== id));
    return target.item;
  };

  const isPending = (id: string) => pendingUndos.some((p) => p.id === id);

  return { pendingUndos, trigger, undo, isPending };
}
