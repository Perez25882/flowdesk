import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Avatar, Icon } from '@/components/ember/kit';
import type { Options, Service, Settings, Staff, Visit } from './ServiceOperations';

const DAY = 86_400_000;
const HOUR_PX = 78;
const HIDDEN = new Set(['CANCELLED', 'NO_SHOW', 'EXPIRED', 'DECLINED']);
const words = (value: string): string => value.toLowerCase().replaceAll('_', ' ');

/** An instant as the shop's wall clock: its date, minutes past midnight, and HH:MM. */
export function clock(iso: string, timeZone: string): { date: string; minutes: number; label: string } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const get = (type: string): string => parts.find((part) => part.type === type)?.value ?? '00';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, minutes: Number(get('hour')) * 60 + Number(get('minute')), label: `${get('hour')}:${get('minute')}` };
}

function tone(visit: Visit): string {
  if (visit.state === 'HELD' || visit.holdUntil || visit.paymentReviewAt) return 'dep';
  if (visit.state === 'CHECKED_IN' || visit.state === 'IN_PROGRESS') return 'sig';
  return visit.state === 'COMPLETED' ? 'done' : '';
}

/**
 * One day of service appointments, a column per person, as the approved mock.
 * The hours come from the opening hours for that weekday, stretched to fit any
 * appointment outside them. Picking an appointment opens its card, where every
 * action lives.
 */
export function DayBoard({ day, setDay, visits, staff, settings, timeZone }: {
  day: string; setDay: (day: string) => void; visits: Visit[]; staff: Staff[]; settings: Settings | null | undefined; timeZone: string;
}): React.JSX.Element {
  const [, setParams] = useSearchParams();
  const shown = visits.filter((visit) => !HIDDEN.has(visit.state));
  const placed = shown.map((visit) => ({ visit, from: clock(visit.appointment.startsAt, timeZone), to: clock(visit.appointment.endsAt, timeZone) }));
  const weekday = new Date(day + 'T00:00:00Z').getUTCDay();
  const hours = settings?.hours.find((entry) => entry.day === weekday);
  const open = Math.min(hours ? Number(hours.open.slice(0, 2)) : 9, ...placed.map((p) => Math.floor(p.from.minutes / 60)));
  const close = Math.max(hours ? Math.ceil(Number(hours.close.slice(0, 2)) + Number(hours.close.slice(3)) / 60) : 17,
    ...placed.map((p) => Math.ceil((p.to.date > day ? 24 * 60 : p.to.minutes) / 60)), open + 1);
  const known = new Set(staff.map((person) => person.id));
  const columns = [...staff.map((person) => ({ id: person.id, name: person.name })),
    ...(placed.some((p) => !p.visit.assignedStaffId || !known.has(p.visit.assignedStaffId)) ? [{ id: '', name: 'Unassigned' }] : [])];
  if (columns.length === 0) columns.push({ id: '', name: 'Unassigned' });
  const monday = Date.parse(day + 'T00:00:00Z') - ((weekday + 6) % 7) * DAY;
  const week = Array.from({ length: 7 }, (_, i) => new Date(monday + i * DAY).toISOString().slice(0, 10));
  const shift = (days: number): void => setDay(new Date(Date.parse(day + 'T00:00:00Z') + days * DAY).toISOString().slice(0, 10));
  const now = clock(new Date().toISOString(), timeZone);
  const top = (minutes: number): number => ((minutes - open * 60) / 60) * HOUR_PX;

  return (
    <div className="shellc grid">
      <div className="card">
        <div className="days">
          {week.map((date) => {
            const d = new Date(date + 'T00:00:00Z');
            return (
              <button key={date} type="button" className="day mono" aria-pressed={date === day} onClick={() => setDay(date)}
                aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}>
                {d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }).toUpperCase()}<b>{d.getUTCDate()}</b>
              </button>
            );
          })}
          <span className="month mono">{new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).toUpperCase()}</span>
          <span className="nav2">
            <button type="button" aria-label="Previous week" onClick={() => shift(-7)}><Icon name="left" size={16} /></button>
            <button type="button" aria-label="Next week" onClick={() => shift(7)} style={{ transform: 'scaleX(-1)' }}><Icon name="left" size={16} /></button>
          </span>
        </div>
        <div className="board">
          <div className="body" style={{ gridTemplateColumns: `64px repeat(${columns.length}, minmax(180px, 1fr))` }}>
            <div className="hrs" aria-hidden="true">
              {Array.from({ length: close - open }, (_, i) => <div key={i} className="mono">{String(open + i).padStart(2, '0')}:00</div>)}
            </div>
            {columns.map((column) => {
              const mine = placed.filter((p) => (column.id ? p.visit.assignedStaffId === column.id
                : !p.visit.assignedStaffId || !known.has(p.visit.assignedStaffId)));
              return (
                <div key={column.id || 'none'} className="sc">
                  <div className="sh">
                    <Avatar name={column.name} size={30} />
                    <div><b>{column.name}</b><small>{mine.length} booked</small></div>
                  </div>
                  <div className="lane" style={{ height: (close - open) * HOUR_PX }}>
                    {mine.map(({ visit, from, to }) => {
                      const end = to.date > day ? 24 * 60 : to.minutes;
                      return (
                        <button key={visit.appointmentId} type="button" className={`bk ${tone(visit)}`}
                          style={{ top: top(from.minutes), height: Math.max(34, ((end - from.minutes) / 60) * HOUR_PX - 6), textAlign: 'left' }}
                          onClick={() => setParams((previous) => { const next = new URLSearchParams(previous); next.set('visit', visit.appointmentId); return next; })}>
                          <span className="mono">{from.label}</span>
                          <b>{visit.service.name}</b>
                          <small>{visit.appointment.customer.name ?? 'Customer'} · {words(visit.state)}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            {now.date === day && now.minutes >= open * 60 && now.minutes <= close * 60 && (
              <div className="now" style={{ top: 56 + top(now.minutes) }} aria-hidden="true" />
            )}
          </div>
        </div>
        {shown.length === 0 && <p className="none">Nothing booked this day.</p>}
      </div>
    </div>
  );
}

function paymentLine(service: Service): string {
  const pay = service.bookingRules.payment;
  if (pay.kind === 'FIXED' && pay.amountMinor) return `${formatCurrency(pay.amountMinor / 100)} deposit`;
  if (pay.kind === 'PERCENT' && pay.percent) return `${pay.percent}% deposit`;
  return pay.kind === 'FULL' ? 'Paid upfront' : '';
}

/** The mock's right rail: the next free times for one service, and everything the shop offers. */
export function ServiceRail({ services, timeZone }: { services: Service[]; timeZone: string }): React.JSX.Element {
  const active = services.filter((service) => service.active);
  const [chosen, choose] = useState('');
  const service = active.find((s) => s.id === chosen) ?? active[0];
  const slots = useQuery({
    queryKey: ['service-operations', 'next-free', service?.id],
    enabled: Boolean(service),
    queryFn: () => apiFetch<Options>('/service-operations/slots?' + new URLSearchParams({
      serviceId: service!.id, quantity: '1', from: new Date().toISOString() })),
  });

  return (
    <div className="rail2">
      <section className="card">
        <h3 className="h3">Next free times</h3>
        {!service ? <p className="mu" style={{ fontSize: 13, marginTop: 4 }}>Add a service to see free times.</p> : (
          <>
            <select aria-label="Service" value={service.id} onChange={(event) => choose(event.target.value)}>
              {active.map((s) => <option key={s.id} value={s.id}>{s.name} · {s.durationMinutes} min</option>)}
            </select>
            {slots.isPending && <p className="mu" style={{ fontSize: 13, marginTop: 12 }}>Looking…</p>}
            {slots.isError && <p className="mu" role="alert" style={{ fontSize: 13, marginTop: 12 }}>Free times could not load.</p>}
            {slots.data && (slots.data.slots.length === 0 ? <p className="mu" style={{ fontSize: 13, marginTop: 12 }}>No free times in the coming days.</p> : (
              <div className="slots">
                {slots.data.slots.slice(0, 6).map((slot) => (
                  <span key={slot.startsAt} className="mono">
                    {new Date(slot.startsAt).toLocaleDateString('en-GB', { weekday: 'short', timeZone })} {clock(slot.startsAt, timeZone).label}
                  </span>
                ))}
              </div>
            ))}
          </>
        )}
      </section>
      <section className="card">
        <h3 className="h3">What you offer</h3>
        <div style={{ marginTop: 12 }}>
          {active.length === 0 && <p className="mu" style={{ fontSize: 13 }}>No services yet.</p>}
          {active.map((s) => (
            <div key={s.id} className="svc">
              <div><b>{s.name}</b><small>{s.durationMinutes} min · {s.capacity} at once</small></div>
              <div className="p num">{Number(s.price) > 0 ? formatCurrency(Number(s.price)).replace(/\.00$/, '') : 'Free'}<small className="mu">{paymentLine(s)}</small></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
