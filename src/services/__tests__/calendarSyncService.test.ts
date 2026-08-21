import { describe, it, expect } from 'vitest';
import { CalendarSyncService, CalendarEventItem } from '../calendarSyncService';

describe('Sincronização de Calendários Corporativos (CalendarSyncService)', () => {
  const sampleEvents: CalendarEventItem[] = [
    {
      id: 'evt-01',
      title: 'Férias Aprovadas',
      employeeName: 'Eduardo Souza',
      startDate: '2026-09-01',
      endDate: '2026-09-15',
      category: 'FERIAS',
      description: 'Férias regulares',
    },
  ];

  it('deve gerar arquivo de feed iCalendar (.ics / RFC 5545) válido', () => {
    const ics = CalendarSyncService.generateICalendarFeed(sampleEvents);

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('VERSION:2.0');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Férias Aprovadas - Eduardo Souza');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260901');
    expect(ics).toContain('CATEGORIES:FERIAS');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('deve gerar URLs de Quick Add para Google Calendar e Outlook', () => {
    const gUrl = CalendarSyncService.getGoogleCalendarQuickAddUrl(sampleEvents[0]);
    expect(gUrl).toContain('calendar.google.com');
    expect(gUrl).toContain('Eduardo%20Souza');

    const oUrl = CalendarSyncService.getOutlookWebQuickAddUrl(sampleEvents[0]);
    expect(oUrl).toContain('outlook.office.com');
    expect(oUrl).toContain('2026-09-01');
  });
});
