import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * The Ember kit: the same pieces the approved Figma mocks were built from
 * (engineering/design/v2/kit.mjs), as React. Class names match the mock CSS in
 * styles/ember.css one for one, so a page ported from a mock keeps its look.
 */

// Static path data, copied from the mock kit. Never user input.
const PATHS = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  receipt: '<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z"/><path d="M9 8.5h6M9 12.5h4"/>',
  chat: '<path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.2 14.2A6.5 6.5 0 0 1 21.5 20"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  box: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19M6.5 15h4"/>',
  chart: '<path d="M4 20.5V11M9.3 20.5V4M14.7 20.5v-6M20 20.5V8"/>',
  team: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  sliders: '<path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1"/><circle cx="15" cy="6.5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15z"/><path d="M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upright: '<path d="M7 17 17 7M8.5 7H17v8.5"/>',
  right: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  spark: '<path d="M12 3.5c.6 4.4 3.6 7.4 8 8-4.4.6-7.4 3.6-8 8-.6-4.4-3.6-7.4-8-8 4.4-.6 7.4-3.6 8-8z"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M11 18h2"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 5.5 8-5.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  down: '<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  truck: '<path d="M2.5 6.5h10.5v9.5H2.5zM13 9.5h4l3.5 3.5v3H13"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  send: '<path d="M4 12 20 4l-4.5 16-3.5-6.5z"/><path d="m12 13.5 3.5-4"/>',
  filter: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
  dots: '<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  logout: '<path d="M14.5 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12h10"/>',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, sw = 1.5, className }: {
  name: IconName; size?: number; sw?: number; className?: string;
}): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn('em-ic', className)}
      dangerouslySetInnerHTML={{ __html: PATHS[name] }} />
  );
}

export function Mark({ size = 28 }: { size?: number }): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className="em-ic">
      <rect width="28" height="28" rx="8.5" fill="#FF5A1F" />
      <rect x="7" y="7.6" width="14" height="3.4" rx="1.7" fill="#fff" />
      <rect x="7" y="12.3" width="9.5" height="3.4" rx="1.7" fill="#fff" />
      <rect x="7" y="17" width="5" height="3.4" rx="1.7" fill="#fff" />
    </svg>
  );
}

export function EmLogo({ size = 28, text = 19 }: { size?: number; text?: number }): React.JSX.Element {
  return <span className="logo" style={{ fontSize: text }}><Mark size={size} /><span>flowdesk</span></span>;
}

export type BtnKind = 'sig' | 'ink' | 'white' | 'ghost' | 'line';

interface BtnLook { kind?: BtnKind | undefined; icon?: IconName | null | undefined; sm?: boolean | undefined; full?: boolean | undefined; children: ReactNode }

function btnClass({ kind = 'sig', icon, sm, full }: Omit<BtnLook, 'children'>, extra?: string): string {
  return cn('btn', `btn-${kind}`, sm && 'sm', full && 'full', !icon && 'noi', extra);
}

function BtnInner({ icon, sm, children }: Pick<BtnLook, 'icon' | 'sm' | 'children'>): React.JSX.Element {
  return <>
    <span>{children}</span>
    {icon && <span className="btn-i"><Icon name={icon} size={sm ? 14 : 16} sw={1.75} /></span>}
  </>;
}

/** A real <button> in the Ember pill. Icon defaults to the up-right arrow, as in the mocks. Takes a ref so dialog triggers can wrap it. */
export const Btn = forwardRef<HTMLButtonElement, BtnLook & Omit<ComponentPropsWithoutRef<'button'>, 'children'>>(
  function Btn({ kind, icon = 'upright', sm, full, children, className, ...rest }, ref) {
    return (
      <button ref={ref} type="button" {...rest} className={btnClass({ kind, icon, sm, full }, className)}>
        <BtnInner icon={icon} sm={sm}>{children}</BtnInner>
      </button>
    );
  });

/** The same pill as a router link. */
export function BtnLink({ to, kind, icon = 'upright', sm, full, children, className }:
  BtnLook & { to: string; className?: string }): React.JSX.Element {
  const cls = btnClass({ kind, icon, sm, full }, className);
  if (to.startsWith('#')) return <a href={to} className={cls}><BtnInner icon={icon} sm={sm}>{children}</BtnInner></a>;
  return <Link to={to} className={cls}><BtnInner icon={icon} sm={sm}>{children}</BtnInner></Link>;
}

export type ChipTone = 'pend' | 'proc' | 'done' | 'canc' | 'sig' | 'dark' | 'info';

export function Chip({ tone, dot = false, children, className }: {
  tone: ChipTone; dot?: boolean; children: ReactNode; className?: string;
}): React.JSX.Element {
  return <span className={cn('chip', `c-${tone}`, className)}>{dot && <i />}{children}</span>;
}

const ORDER_CHIP: Record<string, [ChipTone, string]> = {
  PENDING: ['pend', 'Pending'],
  CONFIRMED: ['info', 'Confirmed'],
  PROCESSING: ['proc', 'Processing'],
  DISPATCHED: ['sig', 'Dispatched'],
  FULFILLED: ['done', 'Fulfilled'],
  CANCELLED: ['canc', 'Cancelled'],
};

/** The status words the mocks use, so chips, filters and timelines say the same thing. */
export function orderStatusLabel(status: string): string {
  return ORDER_CHIP[status]?.[1] ?? status;
}

export function OrderChip({ status }: { status: string }): React.JSX.Element {
  const [tone, label] = ORDER_CHIP[status] ?? ['canc', status];
  return <Chip tone={tone} dot>{label}</Chip>;
}

const AV_TONES = ['#F2D7C4', '#D5E2D0', '#E6DDC6', '#D3DEE6', '#EED3CF', '#DCE3D9'];

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

/** Tone picked from the name, so one customer keeps one colour everywhere. */
export function Avatar({ name, size = 32, tone }: { name: string; size?: number; tone?: number }): React.JSX.Element {
  const t = tone ?? [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return (
    <span className="av" aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: AV_TONES[t % AV_TONES.length] }}>
      {initialsOf(name)}
    </span>
  );
}

/** Smooth line with a soft fill, as the mock's `line()`. */
export function LineChart({ values, width, height, id, stroke = '#FF5A1F', pad = 6 }: {
  values: number[]; width: number; height: number; id: string; stroke?: string; pad?: number;
}): React.JSX.Element | null {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => [i * (width / (values.length - 1)),
    height - pad - ((v - min) / (max - min || 1)) * (height - pad * 2.5)] as const);
  let d = `M${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    const cx = (x0 + x1) / 2;
    d += ` C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`;
  }
  const [lx, ly] = pts[pts.length - 1]!;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"
      style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={stroke} stopOpacity=".22" /><stop offset="1" stopColor={stroke} stopOpacity="0" />
      </linearGradient></defs>
      <path d={`${d} L${width} ${height} L0 ${height}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={stroke} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r={4.5} fill="#fff" stroke={stroke} strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Bars with the last one (or `hi`) in signal orange, as the mock's `bars()`. */
export function Bars({ values, width, height, gap = 6, hi, r = 5 }: {
  values: number[]; width: number; height: number; gap?: number; hi?: number; r?: number;
}): React.JSX.Element | null {
  if (values.length === 0) return null;
  const max = Math.max(...values, 1);
  const bw = (width - gap * (values.length - 1)) / values.length;
  const top = hi ?? values.length - 1;
  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none"
      style={{ display: 'block' }} aria-hidden="true">
      {values.map((v, i) => {
        const bh = Math.max(6, (v / max) * height);
        return <rect key={i} x={i * (bw + gap)} y={height - bh} width={bw} height={bh} rx={r}
          fill={i === top ? '#FF5A1F' : 'rgba(12,12,13,.09)'} />;
      })}
    </svg>
  );
}
