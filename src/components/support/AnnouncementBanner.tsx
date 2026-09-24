import React from 'react';
import { ANNOUNCEMENT_LABEL, useAnnouncements } from './useSupport';

const fmt = (d: string) => new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Faixa no topo do app com manutencoes/incidentes agendados ou em andamento (definidos pelo dono). */
export const AnnouncementBanner: React.FC = () => {
  const { data = [] } = useAnnouncements();
  if (data.length === 0) return null;
  return (
    <>
      {data.map((a) => {
        const scheduled = new Date(a.startsAt).getTime() > Date.now();
        const tone = a.kind === 'INCIDENT' ? 'bg-crit-soft text-crit border-crit/30' : 'bg-amber-50 text-amber-900 border-amber-300';
        return (
          <div key={a.id} className={`border-b px-4 py-2 text-xs font-semibold ${tone}`} role="status">
            {ANNOUNCEMENT_LABEL[a.kind]}{scheduled ? ` agendado para ${fmt(a.startsAt)}` : ''}: {a.title}. {a.body}
            {a.endsAt ? ` (até ${fmt(a.endsAt)})` : ''}
          </div>
        );
      })}
    </>
  );
};
