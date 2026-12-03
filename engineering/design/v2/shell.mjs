// App shell for in-app mocks: sidebar and shared layout CSS.
import { ic, logo, av } from './kit.mjs';

/* ---------- App shell (sidebar) ---------- */
const NAV = [['grid', 'Overview'], ['receipt', 'Orders', '6'], ['chat', 'Messages', '3', 1], ['users', 'Customers'], ['calendar', 'Bookings'], ['box', 'Products'], null, ['card', 'Payments'], ['chart', 'Reports'], null, ['team', 'Team'], ['sliders', 'Settings']];
export const sidebar = (active) => `<aside class="side">
 <div style="padding:2px 8px">${logo(26, 18)}</div>
 <div class="shop"><span class="sq">AC</span><div><b>Ama's Closet</b><small>Accra · Business</small></div>${ic('down', 16)}</div>
 ${NAV.map((n) => !n ? '<div class="sep"></div>' : `<div class="nav${n[1] === active ? ' on' : ''}">${ic(n[0], 18)}<span>${n[1]}</span>${n[2] ? `<em class="${n[3] ? 'hot' : ''}">${n[2]}</em>` : ''}</div>`).join('')}
 <div class="me">${av('AS', 34, 0)}<div><b>Ama Serwaa</b><small>Owner</small></div></div></aside>`;
export const shellCSS = `
.app{display:grid;grid-template-columns:240px 1fr;height:1000px;overflow:hidden}
.side{padding:22px 14px;display:flex;flex-direction:column;gap:5px}
.shop{display:flex;align-items:center;gap:11px;padding:10px;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05),inset 0 0 0 1px var(--line);margin:18px 0}
.shop .sq{width:34px;height:34px;border-radius:10px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px}
.shop b{display:block;font-size:14px;font-weight:600;letter-spacing:-.02em}.shop small{color:var(--mute);font-size:12px;white-space:nowrap}.shop svg{margin-left:auto;color:var(--mute)}
.nav{display:flex;align-items:center;gap:12px;height:40px;padding:0 12px;border-radius:12px;color:#4A4945;font-weight:500}
.nav.on{background:var(--ink);color:#fff;box-shadow:0 8px 20px -10px rgba(12,12,13,.7)}
.nav em{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:600;min-width:22px;height:20px;padding:0 6px;border-radius:99px;background:rgba(12,12,13,.07);display:flex;align-items:center;justify-content:center}
.nav.on em{background:rgba(255,255,255,.16)}.nav em.hot{background:var(--sig);color:#fff}
.sep{height:1px;background:var(--line);margin:8px 12px}
.me{margin-top:auto;display:flex;align-items:center;gap:10px;padding:8px}.me b{font-size:13.5px;display:block}.me small{font-size:12px;color:var(--mute)}
.main{padding:22px 28px 0 12px;position:relative;min-width:0}
.top{display:flex;align-items:center;gap:12px;height:56px;margin-bottom:18px}
.top h1{font-size:30px;font-weight:500;letter-spacing:-.045em}.top .cnt{color:var(--mute);font-size:13px;margin:8px 0 0 4px}
.pillin{display:flex;align-items:center;gap:10px;height:42px;padding:0 14px;border-radius:999px;background:#fff;color:var(--mute);box-shadow:inset 0 0 0 1px var(--line)}
.seg{display:flex;padding:3px;border-radius:99px;background:rgba(12,12,13,.06)}
.seg span{height:32px;padding:0 14px;border-radius:99px;font-size:13px;font-weight:500;color:var(--mute);display:flex;align-items:center;gap:7px}
.seg span.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(12,12,13,.12)}
.seg em{font-style:normal;font-size:11px;padding:1px 6px;border-radius:99px;background:rgba(12,12,13,.07)}.seg em.hot{background:var(--sig);color:#fff}
`;

