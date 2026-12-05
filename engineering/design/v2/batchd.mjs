// Batch D mocks: reports, team, settings (plan and billing), states, 404, mobile. Run: node batchd.mjs
import { writeFileSync } from 'node:fs';
import { ic, logo, btn, status, chip, av, line, bars, page } from './kit.mjs';
import { sidebar, shellCSS } from './shell.mjs';

const out = (f, html) => writeFileSync(new URL(f, import.meta.url), html);
const ini = (n) => n.split(' ').map((w) => w[0]).join('');
const app = (active, body) => `<div class="app">${sidebar(active)}<main class="main">${body}</main></div>`;
const top = (title, count, right) => `<div class="top"><h1>${title}</h1><span class="cnt mono">${count}</span><span style="margin-left:auto"></span>${right}</div>`;

const common = shellCSS + `
.card{border-radius:24px;background:#fff;padding:22px 24px;box-shadow:0 1px 2px rgba(12,12,13,.04),0 20px 40px -30px rgba(12,12,13,.3)}
.shellc{padding:8px;border-radius:30px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
table{width:100%;border-collapse:collapse}
th{font-family:"Geist Mono";font-weight:400;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute2);text-align:left;padding:11px 12px;border-bottom:1px solid var(--line)}
td{padding:12px;border-bottom:1px solid var(--line);white-space:nowrap}tr:last-child td{border:0}
td b{font-weight:500}.r{text-align:right}.mu{color:var(--mute)}
.who{display:flex;align-items:center;gap:11px}.who b{display:block;font-weight:500}.who small{display:block;color:var(--mute);font-size:12.5px}
.h3{font-size:17px;font-weight:600;letter-spacing:-.03em}
.hd{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:13.5px;font-weight:500}.hd .chip,.hd .rt{margin-left:auto}
.big{font-size:46px;font-weight:300;letter-spacing:-.055em;line-height:1;margin-top:14px}
.big sup{font-size:14px;font-weight:500;color:var(--mute);vertical-align:top;position:relative;top:7px;margin-right:5px;letter-spacing:0}
.meter{height:6px;border-radius:99px;background:var(--paper2);overflow:hidden}.meter i{display:block;height:100%;border-radius:99px;background:var(--sig)}
`;

/* ---------- Reports ---------- */
const money = [2100, 2600, 2300, 3100, 2900, 3600, 3300, 3900, 3500, 4200, 3800, 4500, 4300, 4820, 3900, 4100, 4700, 5200, 4600, 5400, 5100, 5800, 5300, 6100, 5600, 6400, 6000, 6800, 6300, 7100];
const SOLD = [['Black sneakers', 42, '15,960', 100], ['Leather sandals', 61, '11,590', 73], ['Ankara dress', 29, '9,280', 58], ['Kente tote', 33, '6,930', 43], ['Wax print shirt', 30, '5,550', 35]];
out('reports.html', page('Flowdesk · Reports', common + `
.rg{display:grid;grid-template-columns:repeat(12,1fr);gap:16px}
.mi{grid-column:span 8;padding-bottom:0;overflow:hidden}
.ax{display:flex;justify-content:space-between;color:var(--mute2);font-size:11px;margin:8px 0 16px}
.ba{grid-column:span 4;display:flex;flex-direction:column;gap:12px}
.st{display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:20px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.04)}
.st .i{width:40px;height:40px;border-radius:12px;background:var(--paper);display:flex;align-items:center;justify-content:center}
.st b{display:block;font-size:26px;font-weight:300;letter-spacing:-.05em}.st small{color:var(--mute);font-size:13px}
.st .chip{margin-left:auto}
.ws{grid-column:span 7}.od{grid-column:span 5}
.sold{display:grid;grid-template-columns:28px 1fr 60px 110px;gap:12px;align-items:center;padding:11px 0;border-top:1px solid var(--line)}
.sold .bar{height:6px;border-radius:9px;background:var(--paper2);overflow:hidden;margin-top:6px}.sold .bar i{display:block;height:100%;background:var(--ink);border-radius:9px}
.sold:first-of-type .bar i{background:var(--sig)}
`, app('Reports', `${top('Reports', 'NOVEMBER 2026', `<div class="seg"><span>7 days</span><span class="on">30 days</span><span>90 days</span></div>${btn('Export', 'line', { icon: '', sm: true })}`)}
<div class="rg">
 <section class="card mi"><div class="hd">Money in <span class="rt mono" style="font-size:11px">GATEWAY-VERIFIED RECEIPTS</span></div>
  <div style="display:flex;align-items:flex-end;gap:16px"><div class="big num"><sup>GHS</sup>138,420<span style="color:var(--mute2)">.00</span></div>${chip('+18% on October', 'c-done')}</div>
  <div style="margin:26px -24px 0">${line(money, 846, 170, { id: 'mi' })}</div>
  <div class="ax mono" style="margin:-24px 0 18px"><span>1 NOV</span><span>8 NOV</span><span>15 NOV</span><span>22 NOV</span><span>30 NOV</span></div></section>
 <div class="ba">
  <div class="st"><span class="i">${ic('receipt', 18)}</span><div><b class="num">612</b><small>Orders received</small></div>${chip('+9%', 'c-done')}</div>
  <div class="st"><span class="i">${ic('check', 18)}</span><div><b class="num">148</b><small>Completed services</small></div>${chip('+4%', 'c-done')}</div>
  <div class="st"><span class="i">${ic('calendar', 18)}</span><div><b class="num">6</b><small>Missed appointments</small></div>${chip('2 more', 'c-sig')}</div>
  <div class="st" style="background:var(--ink);color:#fff"><span class="i" style="background:var(--sig);color:#fff">${ic('spark', 18)}</span><div><b class="num">71%</b><small style="color:rgba(255,255,255,.6)">of orders taken by the assistant</small></div></div>
 </div>
 <section class="card ws"><div class="hd" style="color:var(--ink);font-size:17px;font-weight:600;letter-spacing:-.03em">What sold <span class="rt mono" style="font-size:11px;color:var(--mute)">BY TAKINGS</span></div>
  <div style="margin-top:12px">${SOLD.map(([n, q, a, p], i) => `<div class="sold"><span class="mono mu">0${i + 1}</span><div><b style="font-weight:500">${n}</b><div class="bar"><i style="width:${p}%"></i></div></div><span class="mu num r">${q} sold</span><b class="num r" style="font-weight:500">GHS ${a}</b></div>`).join('')}</div></section>
 <section class="card od"><div class="hd">Orders per day <span class="rt mono" style="font-size:11px">AVG 20</span></div>
  <div style="margin-top:22px">${bars([14, 18, 12, 22, 19, 26, 17, 21, 24, 16, 23, 28, 20, 25, 31], 470, 190, { gap: 8, r: 6, hi: 14 })}</div>
  <div class="ax mono"><span>16 NOV</span><span>23 NOV</span><span>30 NOV</span></div></section>
</div>`)));

/* ---------- Team ---------- */
const STAFF = [
  ['Ama Serwaa', 0, 'ama@amascloset.com', 'Owner', 'c-proc', 'Now', 'Everything'],
  ['Kofi Asare', 1, '024 418 7702', 'Manager', 'c-done', '12 min ago', 'Orders, messages, payments'],
  ['Esi Quaye', 4, '055 230 1194', 'Operations', 'c-done', '1 h ago', 'Orders, bookings, products'],
  ['Yaw Darko', 3, '027 640 5528', 'Delivery', 'c-done', 'Yesterday', 'Deliveries assigned to him'],
  ['Adjoa Boateng', 5, '020 993 1047', 'Operations', 'c-canc', '3 weeks ago', 'Disabled', true],
];
out('team.html', page('Flowdesk · Team', common + `
.tw{display:grid;grid-template-columns:1fr 380px;gap:16px}
.seats{display:flex;align-items:center;gap:14px;margin:4px 8px 14px}.seats .meter{width:160px}
tr.off td{opacity:.45}
.inv{padding:8px;border-radius:30px;background:rgba(255,90,31,.1);box-shadow:inset 0 0 0 1px rgba(255,90,31,.22)}
.inv .card{padding:26px}
.inv h3{font-size:24px;font-weight:500;letter-spacing:-.045em}
.f{margin-top:14px}.f .lb{font-size:13.5px;font-weight:500;margin-bottom:7px}
.in{display:flex;align-items:center;gap:11px;height:50px;padding:0 15px;border-radius:15px;background:#fff;box-shadow:inset 0 0 0 1px var(--line2);font-size:15px}
.in.focus{box-shadow:inset 0 0 0 1.5px var(--sig),0 0 0 5px rgba(255,90,31,.14)}
.cc{padding-right:11px;border-right:1px solid var(--line2);font-weight:500}
.roles{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.roles span{padding:12px 10px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--line2);font-size:13px;font-weight:500;text-align:center}
.roles span.on{background:var(--ink);color:#fff;box-shadow:none}
.roles small{display:block;font-weight:400;font-size:11.5px;color:var(--mute);margin-top:2px}.roles .on small{color:rgba(255,255,255,.6)}
.how{margin-top:16px;padding:14px;border-radius:16px;background:var(--paper);font-size:13px;color:var(--mute);display:flex;gap:10px}
`, app('Team', `${top('Team', '5 PEOPLE', btn('Invite someone', 'ink', { icon: 'plus', sm: true }))}
<div class="tw"><div class="shellc"><div class="card" style="padding:8px 10px">
 <div class="seats"><span class="h3" style="margin-right:auto">Staff</span><span class="mu" style="font-size:13px">4 of 5 seats on Business</span><div class="meter"><i style="width:80%"></i></div></div>
 <table><thead><tr><th>Person</th><th>Role</th><th>Can see</th><th>Last active</th><th></th></tr></thead><tbody>
 ${STAFF.map(([n, t, c, r, rc, w, see, off]) => `<tr${off ? ' class="off"' : ''}><td><div class="who">${av(ini(n), 36, t)}<div><b>${n}</b><small class="${c.includes('@') ? '' : 'mono'}">${c}</small></div></div></td><td>${chip(r, rc)}</td><td class="mu" style="font-size:13px">${see}</td><td class="mu mono" style="font-size:12px">${w}</td><td class="r mu">${ic('dots', 18)}</td></tr>`).join('')}
 </tbody></table></div></div>
 <div class="inv"><div class="card">
  <h3>Invite a staff member</h3><p class="mu" style="font-size:14px;margin-top:6px">They get a text with a code and sign in with their phone. No email or password to remember.</p>
  <div class="f"><div class="lb">Their name</div><div class="in">Akosua Mensah</div></div>
  <div class="f"><div class="lb">Their phone number</div><div class="in focus"><span class="cc">+233</span><span class="mono">24 771 30</span><span style="width:1.5px;height:20px;background:var(--sig);margin-left:-8px"></span></div></div>
  <div class="f"><div class="lb">Role</div><div class="roles"><span>Manager<small>Almost all</small></span><span class="on">Operations<small>Orders, stock</small></span><span>Delivery<small>Own drops</small></span></div></div>
  <div class="how">${ic('lock', 16)}<span>Only the owner can see payouts, plan and billing.</span></div>
  <div style="margin-top:18px">${btn('Send invite', 'sig', { icon: 'send', full: true })}</div>
 </div></div></div>`)));

/* ---------- Settings: plan and billing ---------- */
const SECT = ['Business', 'Account', 'Assistant', 'Automatic replies', 'Payouts', 'Plan and billing'];
const use = (l, v, of, pct, col = 'var(--sig)') => `<div class="u"><div class="ur"><span>${l}</span><b class="num">${v}<span class="mu"> / ${of}</span></b></div><div class="meter"><i style="width:${pct}%;background:${col}"></i></div></div>`;
out('settings.html', page('Flowdesk · Settings', common + `
.sw{display:grid;grid-template-columns:230px 1fr;gap:24px}
.sn{display:flex;flex-direction:column;gap:2px;padding-top:4px}
.sn span{height:40px;padding:0 14px;border-radius:12px;display:flex;align-items:center;font-weight:500;color:#4A4945}
.sn span.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(12,12,13,.06),inset 3px 0 0 var(--sig)}
.pl{display:grid;grid-template-columns:1.1fr 1fr;gap:16px}
.cur{background:var(--ink);color:#fff;position:relative;overflow:hidden}
.cur .g{position:absolute;right:-200px;top:-260px;width:620px;height:520px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.6),rgba(255,90,31,0) 70%)}
.cur .rel{position:relative}
.cur h2{font-size:38px;font-weight:500;letter-spacing:-.05em;margin-top:10px}
.cur .p{display:flex;align-items:baseline;gap:8px;margin:14px 0 22px;color:rgba(255,255,255,.6)}.cur .p b{font-size:22px;font-weight:400;color:#fff;letter-spacing:-.03em}
.u{margin-top:14px}.ur{display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:7px}.ur b{font-weight:500}
.cur .meter{background:rgba(255,255,255,.12)}.cur .mu{color:rgba(255,255,255,.5)}
.opt{display:flex;align-items:center;gap:14px;padding:16px;border-radius:18px;box-shadow:inset 0 0 0 1px var(--line2);margin-top:10px}
.opt b{display:block;font-weight:600;font-size:15px}.opt small{color:var(--mute);font-size:12.5px}.opt .pr{margin-left:auto;white-space:nowrap;text-align:right;font-weight:500}
.opt.on{box-shadow:inset 0 0 0 2px var(--ink)}
.note{margin-top:12px;font-size:12.5px;color:var(--mute);line-height:1.5}
.bill{margin-top:16px}
`, app('Settings', `${top('Settings', 'OWNER ONLY', '')}
<div class="sw"><nav class="sn">${SECT.map((s) => `<span class="${s === 'Plan and billing' ? 'on' : ''}">${s}</span>`).join('')}</nav>
<div>
 <div class="pl">
  <section class="card cur"><div class="g"></div><div class="rel">
   <div class="hd" style="color:rgba(255,255,255,.6)">Your plan ${chip('Renews 1 Jan', 'c-dark')}</div>
   <h2>Business</h2><div class="p"><b class="num">GHS 350</b> a month · paid by MTN MoMo</div>
   ${use('Conversations', '1,240', '2,000', 62)}${use('Staff seats', '4', '5', 80)}${use('Orders', '612', 'Unlimited', 100, 'rgba(255,255,255,.35)')}
  </div></section>
  <section class="card"><div class="h3">Change plan</div><p class="mu" style="font-size:13.5px;margin-top:4px">Moving up takes effect now. Moving down starts on your next renewal.</p>
   <div class="opt"><div><b>Starter</b><small>500 conversations · 1 seat</small></div><span class="pr num">GHS 150</span></div>
   <div class="opt on"><div><b>Business</b><small>2,000 conversations · 5 seats</small></div><span class="pr">${chip('Current', 'c-proc')}</span></div>
   <div class="opt"><div><b>Growth</b><small>10,000 conversations · 20 seats · named support</small></div><span class="pr num">GHS 700</span></div>
   <p class="note">One conversation is one message Flowdesk sends for you. Past the allowance, automatic replies pause until the month turns over; messages and orders keep being recorded.</p></section>
 </div>
 <section class="card bill"><div style="display:flex;align-items:center"><span class="h3">Invoices</span><span style="margin-left:auto">${btn('Change payment method', 'line', { icon: '', sm: true })}</span></div>
  <table style="margin-top:10px"><thead><tr><th>Invoice</th><th>Period</th><th>Paid with</th><th>Status</th><th class="r">Amount</th><th></th></tr></thead><tbody>
  ${['12', '11', '10'].map((m) => `<tr><td class="mono mu" style="font-size:12.5px">FD-2026-${m}</td><td>${{ 12: 'Dec', 11: 'Nov', 10: 'Oct' }[m]} 2026</td><td class="mu">MTN MoMo</td><td>${chip('Paid', 'c-done')}</td><td class="r num"><b>GHS 350.00</b></td><td class="r" style="font-size:13px;font-weight:500">Download</td></tr>`).join('')}
  </tbody></table></section>
</div></div>`)));

/* ---------- States board ---------- */
const state = (art, title, text, actions, cls = '') => `<div class="sc ${cls}"><div class="art">${art}</div><h3>${title}</h3><p>${text}</p><div class="acts">${actions}</div></div>`;
const ghost = `<div class="gh">${[0, 1, 2].map((i) => `<div class="gr" style="opacity:${1 - i * 0.3}"><i class="c"></i><div><i style="width:${120 - i * 20}px"></i><i style="width:${80 - i * 10}px"></i></div><i class="p"></i></div>`).join('')}</div>`;
out('states.html', page('Flowdesk · Empty and error states', `
body{padding:72px 80px 80px}
.head{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:40px}
.head h1{font-size:48px;font-weight:500;letter-spacing:-.055em;line-height:1}.head h1 span{color:var(--mute2)}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.sc{padding:8px;border-radius:32px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
.sc h3,.sc p,.sc .acts{padding-left:26px;padding-right:26px}
.art{height:260px;border-radius:25px;background:#fff;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
.sc h3{font-size:22px;font-weight:500;letter-spacing:-.04em;margin-top:24px}
.sc p{color:var(--mute);font-size:14.5px;margin-top:8px;min-height:64px}
.acts{display:flex;gap:8px;margin:20px 0 22px}
.gh{width:290px;display:flex;flex-direction:column;gap:10px}
.gr{display:flex;align-items:center;gap:12px;padding:12px;border-radius:16px;background:var(--paper)}
.gr i{display:block;height:8px;border-radius:9px;background:rgba(12,12,13,.1);margin:4px 0}.gr .c{width:34px;height:34px;border-radius:99px;margin:0}.gr .p{width:46px;height:20px;border-radius:99px;margin-left:auto;background:rgba(255,90,31,.18)}
.ring{width:120px;height:120px;border-radius:99px;display:flex;align-items:center;justify-content:center;background:var(--sigtint);color:var(--sig);box-shadow:0 0 0 18px rgba(255,90,31,.06),0 0 0 40px rgba(255,90,31,.03)}
.err .art{background:var(--ink)}
.err .ring{background:rgba(255,255,255,.06);color:#fff;box-shadow:0 0 0 18px rgba(255,255,255,.03)}
.code{position:absolute;left:20px;bottom:18px;font-size:11px;color:rgba(255,255,255,.4)}
`, `<div class="head"><div><span class="label">States</span><h1 style="margin-top:12px">When there is nothing yet,<br><span>or something went wrong.</span></h1></div>${logo(28, 19)}</div>
<div class="grid">
 ${state(ghost, 'No orders yet', 'When a customer says yes in the chat, the order lands here. You can also add one by hand.', btn('New order', 'ink', { icon: 'plus', sm: true }) + btn('Connect WhatsApp', 'line', { icon: '', sm: true }))}
 ${state(`<div class="ring">${ic('chat', 44, 1.25)}</div>`, 'Nothing needs you', 'The assistant is handling every chat. Anything it can’t answer will show up here first.', btn('See all messages', 'line', { icon: 'right', sm: true }))}
 ${state(`<div class="ring">${ic('chart', 44, 1.25)}</div><span class="code mono">REPORTS · 503</span>`, 'The report could not load', 'Your data is safe. This is on our side, and it usually clears up in a minute.', btn('Try again', 'sig', { icon: 'right', sm: true }), 'err')}
</div>`));

/* ---------- 404 ---------- */
out('notfound.html', page('Flowdesk · Page not found', `
body{height:900px;background:var(--ink);color:#fff;overflow:hidden;position:relative}
.glow{position:absolute;left:50%;bottom:-520px;width:1600px;height:900px;margin-left:-800px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.8) 0%,rgba(255,90,31,.3) 38%,rgba(255,90,31,0) 70%)}
.gridbg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:62px 62px}
.bar{position:relative;display:flex;justify-content:space-between;align-items:center;padding:36px 56px}
.c{position:relative;text-align:center;margin-top:90px}
.n{font-size:260px;font-weight:300;letter-spacing:-.08em;line-height:.85;color:rgba(255,255,255,.9)}
h1{font-size:48px;font-weight:500;letter-spacing:-.05em;margin-top:26px}
p{color:rgba(255,255,255,.6);font-size:17px;margin:12px auto 34px;max-width:460px}
.acts{display:flex;gap:10px;justify-content:center}
.tk{position:absolute;right:170px;top:330px;transform:rotate(6deg);width:250px;padding:16px;border-radius:20px;background:#fff;color:var(--ink);box-shadow:0 40px 80px -30px rgba(0,0,0,.7)}
.tk .mono{font-size:10.5px;color:var(--mute)}.tk b{display:block;font-weight:500;margin:6px 0 10px}
`, `<div class="gridbg"></div><div class="glow"></div>
<div class="bar">${logo(28, 19)}<span class="mono" style="font-size:12px;color:rgba(255,255,255,.45)">ERROR 404</span></div>
<div class="tk"><span class="mono">ORDER #404</span><b>This page</b>${status('cancelled')}</div>
<div class="c"><div class="n num">404</div><h1>This page isn’t on the shelf.</h1><p>The link may be old, or the page has moved. Your orders and chats are where you left them.</p>
<div class="acts">${btn('Back to Flowdesk home', 'sig', { icon: 'right' })}${btn('Go to sign in', 'ghost', { icon: '' })}</div></div>`));

/* ---------- Mobile ---------- */
const phone = (inner) => `<div class="ph"><div class="scr"><div class="sb mono"><span>9:41</span><span>4G</span></div>${inner}</div></div>`;
const tabs = (on) => `<div class="tb">${[['grid', 'Home'], ['receipt', 'Orders'], ['chat', 'Messages'], ['users', 'Customers'], ['dots', 'More']].map(([i, l]) => `<span class="${l === on ? 'on' : ''}">${ic(i, 20)}${l}${l === 'Messages' ? '<em>3</em>' : ''}</span>`).join('')}</div>`;
const mOrder = (id, n, it, a, p, pc, s, tone) => `<div class="mo"><div class="mt"><span class="mono">#${id}</span>${status(s)}</div><div class="mn">${av(ini(n), 30, tone)}<div><b>${n}</b><small>${it}</small></div><b class="num">GHS ${a}</b></div><div class="mf">${chip(p, pc)}</div></div>`;
out('mobile.html', page('Flowdesk · Mobile', `
body{height:1000px;padding:60px 72px}
.head{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:44px}
.head h1{font-size:48px;font-weight:500;letter-spacing:-.055em;line-height:1}.head h1 span{color:var(--mute2)}
.row{display:flex;gap:48px;justify-content:center}
.ph{width:375px;height:760px;padding:10px;border-radius:56px;background:#1B1B1D;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14),0 60px 100px -40px rgba(12,12,13,.6)}
.scr{position:relative;height:100%;border-radius:47px;overflow:hidden;background:var(--paper);display:flex;flex-direction:column}
.sb{display:flex;justify-content:space-between;padding:16px 28px 6px;font-size:12px;font-weight:500}
.pad{padding:10px 18px;flex:1;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.mh{display:flex;align-items:center;justify-content:space-between}.mh h2{font-size:28px;font-weight:500;letter-spacing:-.05em}
.tb{display:flex;justify-content:space-around;padding:12px 8px 26px;background:#fff;border-top:1px solid var(--line)}
.tb span{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:500;color:var(--mute)}.tb span.on{color:var(--sig)}
.tb em{position:absolute;right:4px;top:-4px;font-style:normal;font-size:9.5px;min-width:16px;height:16px;border-radius:99px;background:var(--sig);color:#fff;display:flex;align-items:center;justify-content:center}
.k{padding:18px;border-radius:24px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05);overflow:hidden}
.k .l{color:var(--mute);font-size:12.5px;font-weight:500}.k .v{font-size:40px;font-weight:300;letter-spacing:-.055em;line-height:1;margin-top:10px}
.k .v sup{font-size:12px;color:var(--mute);font-weight:500;vertical-align:top;position:relative;top:6px;margin-right:4px;letter-spacing:0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hot{background:var(--sig);color:#fff}.hot .l{color:rgba(255,255,255,.85)}
.mo{padding:14px;border-radius:20px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05)}
.mt{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--mute)}
.mn{display:flex;align-items:center;gap:10px;margin-top:10px}.mn b{font-weight:500;font-size:14px}.mn small{display:block;color:var(--mute);font-size:12px}.mn>b{margin-left:auto;font-weight:600}
.mf{margin-top:10px}
.sg{display:flex;gap:6px}.sg span{height:32px;padding:0 13px;border-radius:99px;background:#fff;font-size:12.5px;font-weight:500;display:flex;align-items:center;gap:6px;color:var(--mute);box-shadow:inset 0 0 0 1px var(--line)}
.sg span.on{background:var(--ink);color:#fff;box-shadow:none}.sg em{font-style:normal;font-size:10.5px;padding:0 5px;border-radius:99px;background:var(--sig);color:#fff}
.fab{position:absolute;right:20px;bottom:100px;width:56px;height:56px;border-radius:99px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 30px -10px rgba(12,12,13,.6)}
.th{display:flex;align-items:center;gap:10px;padding:8px 16px 12px;background:#fff;border-bottom:1px solid var(--line)}
.th b{display:block;font-size:14.5px;font-weight:600}.th small{font-size:11.5px;color:var(--mute)}
.hand{margin:12px 14px 0;padding:12px;border-radius:16px;background:var(--ink);color:#fff;font-size:12.5px;display:flex;gap:10px;align-items:center}
.hand i{width:30px;height:30px;border-radius:10px;background:var(--sig);display:flex;align-items:center;justify-content:center;flex:none}
.feed{flex:1;padding:14px;display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:1.4}
.b{max-width:250px;padding:9px 12px;border-radius:17px 17px 17px 5px;background:#fff}
.b.me{align-self:flex-end;background:var(--ink);color:#fff;border-radius:17px 17px 5px 17px}
.sys{align-self:center;height:26px;padding:0 11px;border-radius:99px;background:var(--sigtint);color:var(--sigdeep);font-size:11.5px;font-weight:500;display:flex;align-items:center}
.cmp{margin:0 12px 30px;padding:6px 6px 6px 16px;border-radius:99px;background:#fff;display:flex;align-items:center;box-shadow:0 0 0 1px var(--line2),0 0 0 5px rgba(255,90,31,.1);font-size:13.5px}
.cmp span{margin-left:auto;width:38px;height:38px;border-radius:99px;background:var(--sig);color:#fff;display:flex;align-items:center;justify-content:center}
`, `<div class="head"><div><span class="label">Mobile</span><h1 style="margin-top:12px">Run the shop<br><span>from the counter.</span></h1></div>${logo(28, 19)}</div>
<div class="row">
 ${phone(`<div class="pad"><div class="mh"><div><span class="mono" style="font-size:11px;color:var(--mute)">THU 3 DEC</span><h2>Ama's Closet</h2></div>${av('AS', 40, 0)}</div>
  <div class="k"><div class="l">Takings today</div><div class="v num"><sup>GHS</sup>4,820<span style="color:var(--mute2)">.00</span></div><div style="margin:12px -18px -18px">${line([2100, 2600, 2300, 3100, 2900, 3600, 3300, 3900, 4200, 4820], 319, 70, { id: 'm1' })}</div></div>
  <div class="two"><div class="k"><div class="l">Orders</div><div class="v num">23</div></div><div class="k hot"><div class="l">Needs you</div><div class="v num">3</div></div></div>
  <div class="k" style="padding:14px 16px"><div class="l" style="display:flex;justify-content:space-between">Next booking<span class="mono">10:00</span></div><b style="display:block;font-weight:500;margin-top:6px">Knotless braids</b><small style="font-size:12.5px;color:var(--mute)">Adwoa Mensah · with Esi</small></div>
 </div>${tabs('Home')}`)}
 ${phone(`<div class="pad"><div class="mh"><h2>Orders</h2><span style="width:40px;height:40px;border-radius:99px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px var(--line)">${ic('search', 18)}</span></div>
  <div class="sg"><span class="on">All 23</span><span>Pending</span><span>Unpaid <em>4</em></span></div>
  ${mOrder('1049', 'Kojo Asante', 'Shea body butter', '95.00', 'Unpaid', 'c-canc', 'pending', 2)}
  ${mOrder('1048', 'Akua Mensah', 'Head wrap × 2', '120.00', 'Link sent', 'c-sig', 'pending', 5)}
  ${mOrder('1047', 'Abena Owusu', 'Kente tote, earrings', '260.00', 'Paid · MoMo', 'c-done', 'processing', 1)}
  ${mOrder('1046', 'Yaw Boateng', 'Wax print shirt', '185.00', 'Link sent', 'c-sig', 'pending', 3)}
 </div><span class="fab">${ic('plus', 24, 1.75)}</span>${tabs('Orders')}`)}
 ${phone(`<div class="th">${ic('left', 20)}${av('EA', 36, 4)}<div><b>Efua Asante</b><small>WhatsApp · you're replying</small></div></div>
  <div class="hand"><i>${ic('bell', 15)}</i><span>Asked for GHS 300 for two pairs. Your floor is GHS 340.</span></div>
  <div class="feed"><div class="b">Do you have the leather sandals in 39 and 40?</div>
   <div class="b me">Yes, both in stock. GHS 190 a pair, delivery to Airport is GHS 25.</div>
   <div class="b">Can you do GHS 300 for the two?</div>
   <div class="sys">Assistant paused · below your floor price</div></div>
  <div class="cmp">I can do GHS 350 for both…<span>${ic('send', 17)}</span></div>`)}
</div>`));
console.log('ok');
