// Shared pieces for the v2 "Ember" mock pages: tokens, icons, small components.
// Output is static, self-contained HTML so it can be imported into Figma as is.

const P = {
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
};

export const ic = (name, size = 18, sw = 1.5) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none">${P[name]}</svg>`;

export const mark = (s = 28) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 28 28" aria-hidden="true" style="flex:none"><rect width="28" height="28" rx="8.5" fill="#FF5A1F"/><rect x="7" y="7.6" width="14" height="3.4" rx="1.7" fill="#fff"/><rect x="7" y="12.3" width="9.5" height="3.4" rx="1.7" fill="#fff"/><rect x="7" y="17" width="5" height="3.4" rx="1.7" fill="#fff"/></svg>`;

export const logo = (s = 28, size = 19) =>
  `<span class="logo" style="font-size:${size}px">${mark(s)}<span>flowdesk</span></span>`;

export const btn = (label, kind = 'sig', { icon = 'upright', sm = false, full = false } = {}) =>
  `<span class="btn btn-${kind}${sm ? ' sm' : ''}${full ? ' full' : ''}${icon ? '' : ' noi'}"><span>${label}</span>${icon ? `<span class="btn-i">${ic(icon, sm ? 14 : 16, 1.75)}</span>` : ''}</span>`;

const CHIP = {
  pending: ['c-pend', 'Pending'],
  processing: ['c-proc', 'Processing'],
  fulfilled: ['c-done', 'Fulfilled'],
  cancelled: ['c-canc', 'Cancelled'],
};
export const status = (s) => `<span class="chip ${CHIP[s][0]}"><i></i>${CHIP[s][1]}</span>`;
export const chip = (label, cls) => `<span class="chip ${cls}">${label}</span>`;

const TONES = ['#F2D7C4', '#D5E2D0', '#E6DDC6', '#D3DEE6', '#EED3CF', '#DCE3D9'];
export const av = (initials, size = 32, tone = 0) =>
  `<span class="av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px;background:${TONES[tone % TONES.length]}">${initials}</span>`;

// Smooth line through the values as SVG, with a soft fill under it.
export function line(vals, w, h, { stroke = '#FF5A1F', fill = true, id = 'g', sw = 2, pad = 6 } = {}) {
  const max = Math.max(...vals);
  const min = Math.min(...vals);
  const pts = vals.map((v, i) => [
    +(i * (w / (vals.length - 1))).toFixed(1),
    +(h - pad - ((v - min) / (max - min || 1)) * (h - pad * 2.5)).toFixed(1),
  ]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = ((x0 + x1) / 2).toFixed(1);
    d += ` C${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible">${
    fill
      ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${stroke}" stop-opacity=".22"/><stop offset="1" stop-color="${stroke}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${w} ${h} L0 ${h}Z" fill="url(#${id})"/>`
      : ''
  }<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"/><circle cx="${lx}" cy="${ly}" r="4.5" fill="#fff" stroke="${stroke}" stroke-width="2"/></svg>`;
}

export function bars(vals, w, h, { gap = 6, hi = vals.length - 1, base = 'rgba(12,12,13,.09)', top = '#FF5A1F', r = 5 } = {}) {
  const max = Math.max(...vals);
  const bw = (w - gap * (vals.length - 1)) / vals.length;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">${vals
    .map((v, i) => {
      const bh = Math.max(6, (v / max) * h);
      return `<rect x="${(i * (bw + gap)).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${r}" fill="${i === hi ? top : base}"/>`;
    })
    .join('')}</svg>`;
}

export const CSS = `
:root{--ink:#0C0C0D;--ink2:#18181A;--ink3:#232326;--paper:#F3F2EF;--paper2:#EAE8E3;
--line:rgba(12,12,13,.07);--line2:rgba(12,12,13,.12);--mute:#6E6D69;--mute2:#9C9B96;
--sig:#FF5A1F;--sigdeep:#C2410C;--sigtint:#FFEDE5;--spring:cubic-bezier(.32,.72,0,1)}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Geist,ui-sans-serif,system-ui,sans-serif;color:var(--ink);background:var(--paper);-webkit-font-smoothing:antialiased;font-size:14px;line-height:1.45;letter-spacing:-.006em}
.mono{font-family:"Geist Mono",ui-monospace,monospace;letter-spacing:0}
.num{font-variant-numeric:tabular-nums}
.logo{display:inline-flex;align-items:center;gap:9px;font-weight:600;letter-spacing:-.04em}
.btn{display:inline-flex;align-items:center;gap:14px;height:50px;padding:0 6px 0 24px;border-radius:999px;font-weight:500;font-size:15px;letter-spacing:-.01em;white-space:nowrap;transition:transform .5s var(--spring)}
.btn.full{width:100%;justify-content:space-between}
.btn.noi{padding:0 24px}
.btn-i{width:38px;height:38px;border-radius:999px;display:flex;align-items:center;justify-content:center}
.btn.sm{height:40px;font-size:14px;padding:0 5px 0 18px;gap:10px}.btn.sm.noi{padding:0 18px}.btn.sm .btn-i{width:30px;height:30px}
.btn-sig{background:var(--sig);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 10px 30px -10px rgba(255,90,31,.75)}
.btn-sig .btn-i{background:rgba(255,255,255,.2)}
.btn-ink{background:var(--ink);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 10px 24px -12px rgba(12,12,13,.6)}
.btn-ink .btn-i{background:rgba(255,255,255,.13)}
.btn-white{background:#fff;color:var(--ink)}.btn-white .btn-i{background:var(--paper)}
.btn-ghost{color:#fff;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.btn-line{color:var(--ink);background:#fff;box-shadow:inset 0 0 0 1px var(--line2)}
.chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px;border-radius:999px;font-size:12px;font-weight:500;white-space:nowrap;letter-spacing:-.005em}
.chip i{width:6px;height:6px;border-radius:99px;background:currentColor;flex:none}
.c-pend{background:#FDF1DF;color:#9A5208}.c-proc{background:rgba(12,12,13,.06);color:var(--ink)}
.c-done{background:#E5F3EA;color:#16703A}.c-canc{background:rgba(12,12,13,.04);color:#8C8B86}
.c-sig{background:var(--sigtint);color:var(--sigdeep)}.c-dark{background:rgba(255,255,255,.1);color:#fff}
.av{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;font-weight:600;color:var(--ink);flex:none;letter-spacing:-.02em}
.eyebrow{display:inline-flex;align-items:center;gap:9px;height:30px;padding:0 14px 0 11px;border-radius:999px;font-size:12.5px;font-weight:500}
.eyebrow b{width:7px;height:7px;border-radius:99px;background:var(--sig);box-shadow:0 0 0 4px rgba(255,90,31,.2)}
.label{font-family:"Geist Mono",ui-monospace,monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.shell{padding:6px;border-radius:28px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
.core{background:#fff;border-radius:22px;box-shadow:0 1px 2px rgba(12,12,13,.04),0 12px 32px -18px rgba(12,12,13,.18)}
`;

export const page = (title, css, body, width = 1440) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<meta name="viewport" content="width=${width}">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>${CSS}body{width:${width}px}${css}</style></head>
<body>${body}</body></html>`;
