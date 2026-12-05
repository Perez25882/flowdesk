import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';

/** iPhone, iPad and Mac open webcal:// links straight in Calendar as a subscription. */
export const appleLink = (url: string): string => url.replace(/^https?:\/\//, 'webcal://');

/** Google Calendar adds a subscription from a cid link; it fetches the feed from Google's servers. */
export const googleLink = (url: string): string =>
  `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(appleLink(url))}`;

/** The owner's private calendar link. The server keeps only a hash, so the address is known only right after it is made. */
export function useCalendarLink() {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['calendar-link'], queryFn: () => apiFetch<{ active: boolean }>('/calendar-link') });
  const refresh = () => qc.invalidateQueries({ queryKey: ['calendar-link'] });
  const make = useMutation({
    mutationFn: () => apiFetch<{ active: true; url: string }>('/calendar-link', { method: 'POST' }),
    onSuccess: refresh,
  });
  const stop = useMutation({
    mutationFn: () => apiFetch<{ active: false }>('/calendar-link', { method: 'DELETE' }),
    onSuccess: () => { make.reset(); return refresh(); },
  });
  return { status, make, stop };
}
