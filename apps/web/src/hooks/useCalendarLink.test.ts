import { describe, expect, it } from 'vitest';
import { appleLink, googleLink } from './useCalendarLink';

const url = 'https://app.flowdesk.test/api/v1/calendar/abc_DEF-123.ics';

describe('calendar subscription links', () => {
  it('opens in Apple Calendar as a webcal subscription', () => {
    expect(appleLink(url)).toBe('webcal://app.flowdesk.test/api/v1/calendar/abc_DEF-123.ics');
  });

  it('hands Google the whole feed address, encoded', () => {
    expect(googleLink(url)).toBe(
      'https://calendar.google.com/calendar/r?cid=webcal%3A%2F%2Fapp.flowdesk.test%2Fapi%2Fv1%2Fcalendar%2Fabc_DEF-123.ics',
    );
  });
});
