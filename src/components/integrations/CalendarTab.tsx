import React from 'react';
import { Calendar, Download, ExternalLink } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { CalendarSyncService } from '../../services/calendarSyncService';
import { useCalendarEvents } from './useCalendarEvents';

export const CalendarTab: React.FC = () => {
  const { events, loading } = useCalendarEvents();

  const handleDownloadICal = () => {
    const ics = CalendarSyncService.generateICalendarFeed(events, 'Grid RH - Calendário Corporativo');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'GRID_RH_CALENDARIO.ics');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-accent-soft text-accent rounded-xl border border-accent/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">Calendário Corporativo de Ausências & Férias</h2>
              <p className="text-xs text-ink-muted">Férias aprovadas e feriados nacionais do ano corrente.</p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handleDownloadICal} disabled={events.length === 0} leftIcon={<Download className="w-3.5 h-3.5" />}>
            Baixar Feed iCal (.ics)
          </Button>
        </div>

        {loading ? (
          <p className="text-xs text-ink-muted text-center py-8">Carregando eventos...</p>
        ) : events.length === 0 ? (
          <p className="text-xs text-ink-muted text-center py-8">Nenhum evento encontrado.</p>
        ) : (
          <div className="space-y-3">
            {events.map((evt) => (
              <div key={evt.id} className="p-4 bg-app-raised rounded-xl border border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-ink text-sm">{evt.title}</span>
                    <Badge variant="info" size="sm">{evt.category}</Badge>
                  </div>
                  <p className="text-ink-muted mt-0.5">{evt.description}</p>
                  <span className="font-mono text-ink-muted mt-1 block tabular-nums">
                    {evt.employeeName !== 'Todos' && `${evt.employeeName} • `}
                    Período: {evt.startDate} até {evt.endDate}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={CalendarSyncService.getGoogleCalendarQuickAddUrl(evt)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-app-surface border border-line rounded-lg text-ink font-semibold hover:bg-app-raised flex items-center gap-1 shadow-sm"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Google Calendar
                  </a>

                  <a
                    href={CalendarSyncService.getOutlookWebQuickAddUrl(evt)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 bg-app-surface border border-line rounded-lg text-ink font-semibold hover:bg-app-raised flex items-center gap-1 shadow-sm"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Outlook 365
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
