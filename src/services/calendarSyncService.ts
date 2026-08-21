// ==============================================================================
// SINCRONIZAÇÃO DE CALENDÁRIOS CORPORATIVOS (GOOGLE CALENDAR / OUTLOOK 365)
// Geração de feeds iCalendar (.ics / RFC 5545) para Férias, Folgas e Ausências
// ==============================================================================

export interface CalendarEventItem {
  id: string;
  title: string;
  description: string;
  startDate: string; // Formato "YYYY-MM-DD"
  endDate: string; // Formato "YYYY-MM-DD"
  employeeName: string;
  employeeEmail?: string;
  category: 'FERIAS' | 'FOLGA_BANCO' | 'ATESTADO' | 'FERIADO';
}

export class CalendarSyncService {
  /**
   * Converte uma data "YYYY-MM-DD" para o formato ICS "YYYYMMDD"
   */
  private static formatDateToICS(dateStr: string): string {
    return dateStr.replace(/-/g, '');
  }

  /**
   * Gera um arquivo iCalendar (.ics) RFC 5545 compatível com Google Calendar, Outlook e Apple Calendar
   */
  public static generateICalendarFeed(
    events: CalendarEventItem[],
    calendarTitle: string = 'Grid RH - Calendário de Férias & Ausências'
  ): string {
    const lines: string[] = [];

    // Cabeçalho do Calendário (VCALENDAR)
    lines.push('BEGIN:VCALENDAR');
    lines.push('VERSION:2.0');
    lines.push('PRODID:-//Grid RH Enterprise//Calendar Sync v4.2//PT-BR');
    lines.push('CALSCALE:GREGORIAN');
    lines.push('METHOD:PUBLISH');
    lines.push(`X-WR-CALNAME:${calendarTitle}`);
    lines.push('X-WR-TIMEZONE:America/Sao_Paulo');

    const nowICS = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

    for (const evt of events) {
      const dtStart = this.formatDateToICS(evt.startDate);
      // No padrão iCal, DTEND para eventos de dia inteiro é exclusivo (dia seguinte)
      const nextDay = new Date(evt.endDate);
      nextDay.setDate(nextDay.getDate() + 1);
      const dtEnd = nextDay.toISOString().split('T')[0].replace(/-/g, '');

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${evt.id}@gridrh.com.br`);
      lines.push(`DTSTAMP:${nowICS}`);
      lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
      lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
      lines.push(`SUMMARY:${evt.title} - ${evt.employeeName}`);
      lines.push(`DESCRIPTION:${evt.description}`);
      lines.push(`CATEGORIES:${evt.category}`);
      lines.push('TRANSP:OPAQUE');
      lines.push('STATUS:CONFIRMED');
      lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return lines.join('\r\n');
  }

  /**
   * Gera uma URL de adição rápida para o Google Calendar
   */
  public static getGoogleCalendarQuickAddUrl(evt: CalendarEventItem): string {
    const title = encodeURIComponent(`${evt.title} - ${evt.employeeName}`);
    const details = encodeURIComponent(evt.description);
    const dtStart = this.formatDateToICS(evt.startDate);
    const nextDay = new Date(evt.endDate);
    nextDay.setDate(nextDay.getDate() + 1);
    const dtEnd = nextDay.toISOString().split('T')[0].replace(/-/g, '');

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dtStart}/${dtEnd}&details=${details}&location=Empresa`;
  }

  /**
   * Gera uma URL de adição rápida para o Microsoft Outlook 365 Web
   */
  public static getOutlookWebQuickAddUrl(evt: CalendarEventItem): string {
    const subject = encodeURIComponent(`${evt.title} - ${evt.employeeName}`);
    const body = encodeURIComponent(evt.description);

    return `https://outlook.office.com/calendar/0/deeplink/compose?subject=${subject}&body=${body}&startdt=${evt.startDate}T08:00:00&enddt=${evt.endDate}T18:00:00&allday=true`;
  }
}
