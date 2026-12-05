import { describe, expect, it } from 'vitest';
import { buildCalendar, escapeText, fold } from '../src/modules/calendar/calendar.ics.js';

const now = new Date('2026-12-04T12:00:00Z');

describe('calendar feed text', () => {
  it('escapes the characters iCalendar reserves', () => {
    expect(escapeText('Wash, style; then\nback\\up')).toBe('Wash\\, style\\; then\\nback\\\\up');
  });

  it('folds long lines at 75 bytes without splitting a character', () => {
    const line = `SUMMARY:${'é'.repeat(60)}`;
    const folded = fold(line);
    const parts = folded.split('\r\n');
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every((p) => Buffer.byteLength(p, 'utf8') <= 75)).toBe(true);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join('')).toBe(line);
  });

  it('writes a booking in UTC with a reminder an hour before', () => {
    const ics = buildCalendar('Adjoa Beauty — Flowdesk', [{ uid: 'appointment-1@flowdesk', summary: 'Makeup · Ama',
      start: new Date('2026-12-12T10:00:00Z'), end: new Date('2026-12-12T11:30:00Z'), alarmMinutes: 60 }], now);
    expect(ics).toContain('DTSTART:20261212T100000Z\r\nDTEND:20261212T113000Z\r\n');
    expect(ics).toContain('TRIGGER:-PT60M');
    expect(ics).toContain('DTSTAMP:20261204T120000Z');
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('writes a due date as a whole day with a reminder that morning', () => {
    const ics = buildCalendar('Shop', [{ uid: 'job-1@flowdesk', summary: 'Due: wig', start: new Date('2026-12-06T12:00:00Z'), allDay: true, alarmMinutes: 480 }], now);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261206\r\nDTEND;VALUE=DATE:20261207');
    expect(ics).toContain('TRIGGER:PT480M');
  });
});
