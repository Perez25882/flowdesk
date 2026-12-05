/**
 * A tiny iCalendar (RFC 5545) writer: just what a phone calendar needs to show
 * bookings and due dates with a reminder. Times go out in UTC, so no time-zone
 * blocks are needed and every calendar app shows them in the phone's own zone.
 */

export interface CalendarEvent {
  uid: string;
  summary: string;
  description?: string;
  start: Date;
  /** Timed events only. */
  end?: Date;
  /** A whole day, such as the day a drop-off is promised. `start` gives the date. */
  allDay?: boolean;
  /** Minutes before the start to remind; for all-day events, minutes after midnight (negative = before). */
  alarmMinutes?: number;
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const day = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');

/** Text values must escape backslashes, commas, semicolons and line breaks. */
export function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lines longer than 75 octets continue on the next line after a space. */
export function fold(line: string): string {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let start = 0;
  while (start < bytes.length) {
    let end = Math.min(start + (start === 0 ? 75 : 74), bytes.length);
    // Never split a multi-byte character: back up to its first byte.
    while (end < bytes.length && (bytes[end]! & 0xc0) === 0x80) end -= 1;
    parts.push(bytes.subarray(start, end).toString('utf8'));
    start = end;
  }
  return parts.join('\r\n ');
}

function alarm(trigger: string, summary: string): string[] {
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(summary)}`, `TRIGGER:${trigger}`, 'END:VALARM'];
}

function eventLines(event: CalendarEvent, now: Date): string[] {
  const lines = ['BEGIN:VEVENT', `UID:${event.uid}`, `DTSTAMP:${stamp(now)}`];
  if (event.allDay) {
    const next = new Date(event.start.getTime() + 86_400_000);
    lines.push(`DTSTART;VALUE=DATE:${day(event.start)}`, `DTEND;VALUE=DATE:${day(next)}`, 'TRANSP:TRANSPARENT');
  } else {
    lines.push(`DTSTART:${stamp(event.start)}`, `DTEND:${stamp(event.end ?? event.start)}`);
  }
  lines.push(`SUMMARY:${escapeText(event.summary)}`);
  if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
  if (event.alarmMinutes !== undefined) {
    const minutes = event.allDay ? event.alarmMinutes : -event.alarmMinutes;
    lines.push(...alarm(`${minutes < 0 ? '-' : ''}PT${Math.abs(minutes)}M`, event.summary));
  }
  lines.push('END:VEVENT');
  return lines;
}

export function buildCalendar(name: string, events: CalendarEvent[], now = new Date()): string {
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Flowdesk//Bookings//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
    // Asks calendar apps to check for changes every hour; most check less often whatever we say.
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    ...events.flatMap((event) => eventLines(event, now)),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}
