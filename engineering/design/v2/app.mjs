// Dashboard overview and sign-in mocks. Run: node app.mjs
import { writeFileSync } from 'node:fs';
import { ic, mark, logo, btn, status, chip, av, line, bars, page } from './kit.mjs';

const out = (f, html) => writeFileSync(new URL(f, import.meta.url), html);

/* ---------- Dashboard ---------- */
const NAV = [
  ['grid', 'Overview', '', true],
  ['receipt', 'Orders', '6'],
  ['chat', 'Messages', '3', false, true],
  ['users', 'Customers'],
  ['calendar', 'Bookings'],
  ['box', 'Products'],
  null,
  ['card', 'Payments'],
  ['chart', 'Reports'],
  null,
  ['team', 'Team'],
  ['sliders', 'Settings'],
];
const navItem = ([i, l, n = '', on = false, hot = false]) =>
  `<div class="nav${on ? ' on' : ''}">${ic(i, 18)}<span>${l}</span>${n ? `<em class="${hot ? 'hot' : ''}">${n}</em>` : ''}</div>`;

const ORDERS = [
  ['1047', 'Abena Owusu', 'Kente tote, Beaded earrings', 'Paid · MoMo', 'c-done', 'processing', '260.00', '10:12', 1],
  ['1046', 'Yaw Boateng', 'Wax print shirt, size L', 'Link sent', 'c-sig', 'pending', '185.00', '09:58', 3],
  ['1045', 'Efua Asante', 'Leather sandals ×2, Head wrap', 'Paid · Card', 'c-done', 'fulfilled', '540.00', '09:31', 4],
  ['1044', 'Kojo Amponsah', 'Shea body butter', 'Paid · MoMo', 'c-done', 'fulfilled', '95.00', '09:12', 2],
  ['1043', 'Akosua Darko', 'Ankara dress, size 10', 'Unpaid', 'c-canc', 'cancelled', '320.00', '08:47', 5],
  ['1042', 'Kwame Mensah', 'Black sneakers, size 42', 'Paid · MoMo', 'c-done', 'fulfilled', '405.00', '08:20', 0],
];
const orderRow = ([id, name, items, pay, pc, st, amt, t, tone]) => `<tr>
<td><span class="mono oid">#${id}</span></td>
<td><div class="who">${av(name.split(' ').map((w) => w[0]).join(''), 28, tone)}<div><b>${name}</b><small>${items}</small></div></div></td>
<td>${chip(pay, pc)}</td><td>${status(st)}</td>
<td class="r num"><b>GHS ${amt}</b></td><td class="r mono t">${t}</td></tr>`;

const takings = [2100, 2600, 2300, 3100, 2900, 3600, 3300, 3900, 3500, 4200, 3800, 4500, 4300, 4820];
const week = [18, 22, 15, 26, 24, 31, 23];

const dashCSS = `
body{background:var(--paper)}
.app{display:grid;grid-template-columns:256px 1fr;min-height:1000px}
.side{padding:22px 16px;display:flex;flex-direction:column;gap:6px}
.shop{display:flex;align-items:center;gap:11px;padding:10px;border-radius:16px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05),inset 0 0 0 1px var(--line);margin:18px 0 18px}
.shop .sq{width:34px;height:34px;border-radius:10px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:13px}
.shop b{display:block;font-size:14px;font-weight:600;letter-spacing:-.02em}.shop small{color:var(--mute);font-size:12px}
.shop svg{margin-left:auto;color:var(--mute)}
.nav{display:flex;align-items:center;gap:12px;height:40px;padding:0 12px;border-radius:12px;color:#4A4945;font-weight:500;font-size:14px}
.nav.on{background:var(--ink);color:#fff;box-shadow:0 8px 20px -10px rgba(12,12,13,.7)}
.nav em{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:600;min-width:22px;height:20px;padding:0 6px;border-radius:99px;background:rgba(12,12,13,.07);display:flex;align-items:center;justify-content:center}
.nav em.hot{background:var(--sig);color:#fff}
.sep{height:1px;background:var(--line);margin:8px 12px}
.usage{margin-top:auto;padding:16px;border-radius:18px;background:#fff;box-shadow:inset 0 0 0 1px var(--line)}
.usage .row{display:flex;justify-content:space-between;align-items:baseline;margin:8px 0 10px}
.usage b{font-size:20px;font-weight:400;letter-spacing:-.03em}.usage small{color:var(--mute);font-size:12px}
.meter{height:6px;border-radius:99px;background:var(--paper2);overflow:hidden}.meter i{display:block;height:100%;width:62%;border-radius:99px;background:var(--sig)}
.me{display:flex;align-items:center;gap:10px;padding:14px 8px 0}.me b{font-size:13.5px;display:block}.me small{font-size:12px;color:var(--mute)}
.main{padding:22px 32px 40px 16px}
.top{display:flex;align-items:center;gap:12px;height:56px;margin-bottom:22px}
.top h1{font-size:30px;font-weight:500;letter-spacing:-.045em}
.top .date{color:var(--mute);font-size:12px;margin-left:12px;margin-top:6px}
.search{margin-left:auto;display:flex;align-items:center;gap:10px;width:300px;height:42px;padding:0 8px 0 14px;border-radius:999px;background:#fff;color:var(--mute);box-shadow:inset 0 0 0 1px var(--line)}
.search kbd{margin-left:auto;font-family:"Geist Mono";font-size:11px;padding:3px 7px;border-radius:7px;background:var(--paper);color:var(--mute)}
.iconbtn{width:42px;height:42px;border-radius:99px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px var(--line);position:relative}
.iconbtn i{position:absolute;top:10px;right:11px;width:8px;height:8px;border-radius:99px;background:var(--sig);box-shadow:0 0 0 2px #fff}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:16px}
.k{padding:22px 24px;border-radius:24px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.04),0 20px 40px -28px rgba(12,12,13,.25)}
.k .hd{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:13.5px;font-weight:500}
.k .hd .chip{margin-left:auto}
.big{font-size:60px;font-weight:300;letter-spacing:-.055em;line-height:1;margin-top:18px}
.big sup{font-size:18px;font-weight:500;letter-spacing:-.01em;vertical-align:top;position:relative;top:9px;margin-right:6px;color:var(--mute)}
.big span{color:var(--mute2)}
.k1{grid-column:span 5;padding-bottom:0;overflow:hidden}
.k1 .axis{display:flex;justify-content:space-between;color:var(--mute2);font-size:11px;margin:8px 0 14px}
.k2{grid-column:span 4}
.seg{display:flex;gap:4px;height:10px;margin:26px 0 18px}.seg i{border-radius:99px}
.legend{display:grid;gap:10px}.legend div{display:flex;align-items:center;gap:10px;font-size:13.5px}.legend i{width:8px;height:8px;border-radius:3px}
.legend b{margin-left:auto;font-weight:500}
.k3{grid-column:span 3;background:var(--sig);color:#fff;position:relative;overflow:hidden;box-shadow:0 24px 48px -24px rgba(255,90,31,.8)}
.k3 .hd{color:rgba(255,255,255,.85)}
.k3 .ring{position:absolute;right:-70px;top:-70px;width:220px;height:220px;border-radius:999px;border:1px solid rgba(255,255,255,.18)}
.k3 .ring.b{right:-30px;top:-30px;width:140px;height:140px}
.k3 p{font-size:14px;color:rgba(255,255,255,.88);margin:10px 0 18px;max-width:200px}
.stack{display:flex}.stack .av{box-shadow:0 0 0 2.5px var(--sig);margin-right:-8px}
.k3 .btn{margin-top:22px}
.panel{grid-column:span 8;padding:8px;border-radius:28px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
.panel .core{padding:8px 8px 6px}
.ph{display:flex;align-items:center;gap:10px;padding:14px 16px 12px}
.ph h2{font-size:17px;font-weight:600;letter-spacing:-.03em}
.ph .tabs{display:flex;gap:2px;margin-left:16px;padding:3px;border-radius:99px;background:var(--paper)}
.ph .tabs span{height:28px;padding:0 12px;border-radius:99px;font-size:12.5px;font-weight:500;color:var(--mute);display:flex;align-items:center}
.ph .tabs span.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(12,12,13,.1)}
.ph .more{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500}
table{width:100%;border-collapse:collapse}
th{font-family:"Geist Mono";font-weight:400;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute2);text-align:left;padding:10px 16px;border-bottom:1px solid var(--line)}
td{white-space:nowrap;padding:13px 16px;border-bottom:1px solid var(--line);vertical-align:middle}
tr:last-child td{border-bottom:0}
.r{text-align:right}.oid{font-size:12.5px;color:var(--mute)}.t{color:var(--mute2);font-size:12px}
.who{display:flex;align-items:center;gap:11px}.who b{display:block;font-weight:500;font-size:14px}.who small{display:block;color:var(--mute);font-size:12.5px;max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
td b{font-weight:500}
.rail{grid-column:span 4;display:flex;flex-direction:column;gap:16px}
.slot{display:grid;grid-template-columns:54px 1fr;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.slot:first-of-type{border-top:0}
.slot .tm{font-size:12px;color:var(--mute);padding-top:2px}
.slot .bk{padding:10px 12px;border-radius:12px;background:var(--paper);border-left:3px solid var(--ink)}
.slot .bk.now{background:var(--sigtint);border-left-color:var(--sig)}
.slot .bk b{display:block;font-size:13.5px;font-weight:500}.slot .bk small{color:var(--mute);font-size:12px}
.wk{display:flex;justify-content:space-between;color:var(--mute2);font-size:11px;margin-top:8px}
`;

const dashboard = page(
  'Flowdesk · Overview',
  dashCSS,
  `<div class="app">
<aside class="side">
  <div style="padding:2px 8px">${logo(26, 18)}</div>
  <div class="shop"><span class="sq">AC</span><div><b>Ama's Closet</b><small>Accra · Business</small></div>${ic('down', 16)}</div>
  ${NAV.map((n) => (n ? navItem(n) : '<div class="sep"></div>')).join('')}
  <div class="usage"><div class="label">Conversations</div>
    <div class="row"><b class="num">1,240</b><small>of 2,000 this month</small></div>
    <div class="meter"><i></i></div></div>
  <div class="me">${av('AS', 34, 0)}<div><b>Ama Serwaa</b><small>Owner</small></div></div>
</aside>
<main class="main">
  <div class="top"><h1>Overview</h1><span class="date mono">THU 3 DEC</span>
    <div class="search">${ic('search', 17)}<span>Search orders, customers</span><kbd>Ctrl K</kbd></div>
    <span class="iconbtn">${ic('bell', 18)}<i></i></span>
    ${btn('New order', 'ink', { icon: 'plus', sm: true })}
  </div>
  <div class="grid">
    <section class="k k1">
      <div class="hd">Takings today ${chip('+12% on last Thursday', 'c-done')}</div>
      <div class="big num"><sup>GHS</sup>4,820<span>.00</span></div>
      <div style="margin:22px -24px 0">${line(takings, 532, 96, { id: 'tk' })}</div>
    </section>
    <section class="k k2">
      <div class="hd">Orders today</div>
      <div class="big num">23</div>
      <div class="seg"><i style="flex:6;background:#F4B455"></i><i style="flex:5;background:var(--ink)"></i><i style="flex:12;background:#3FA66A"></i></div>
      <div class="legend">
        <div><i style="background:#F4B455"></i>Pending<b class="num">6</b></div>
        <div><i style="background:var(--ink)"></i>Processing<b class="num">5</b></div>
        <div><i style="background:#3FA66A"></i>Fulfilled<b class="num">12</b></div>
      </div>
    </section>
    <section class="k k3"><span class="ring"></span><span class="ring b"></span>
      <div class="hd">${ic('spark', 16)} Needs you</div>
      <div class="big num">3</div>
      <p>The assistant stopped and handed these chats to you.</p>
      <div class="stack">${av('EA', 30, 4)}${av('YB', 30, 3)}${av('NA', 30, 2)}</div>
      ${btn('Open inbox', 'white', { icon: 'right', sm: true })}
    </section>

    <section class="panel"><div class="core">
      <div class="ph"><h2>Recent orders</h2>
        <div class="tabs"><span class="on">All</span><span>Pending</span><span>Unpaid</span><span>To deliver</span></div>
        <span class="more">View all ${ic('right', 15)}</span></div>
      <table><thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Status</th><th class="r">Total</th><th class="r">Time</th></tr></thead>
      <tbody>${ORDERS.map(orderRow).join('')}</tbody></table>
    </div></section>

    <div class="rail">
      <section class="k">
        <div class="hd" style="color:var(--ink);font-size:16px;font-weight:600;letter-spacing:-.03em">Bookings today <span class="mono" style="margin-left:auto;color:var(--mute);font-size:12px;font-weight:400">3</span></div>
        <div style="margin-top:12px">
          <div class="slot"><span class="tm mono">10:00</span><div class="bk now"><b>Knotless braids</b><small>Adwoa Mensah · 3 h · with Esi</small></div></div>
          <div class="slot"><span class="tm mono">13:30</span><div class="bk"><b>Dress fitting</b><small>Esi Quaye · 45 min</small></div></div>
          <div class="slot"><span class="tm mono">16:00</span><div class="bk"><b>Pick-up, order #1039</b><small>Kofi Asare · in shop</small></div></div>
        </div>
      </section>
      <section class="k">
        <div class="hd">Orders this week <span class="mono" style="margin-left:auto;font-size:12px">159</span></div>
        <div style="margin-top:18px">${bars(week, 324, 92, { gap: 10, r: 7 })}</div>
        <div class="wk mono"><span>FRI</span><span>SAT</span><span>SUN</span><span>MON</span><span>TUE</span><span>WED</span><span>THU</span></div>
      </section>
    </div>
  </div>
</main></div>`,
);
out('dashboard.html', dashboard);

/* ---------- Sign in ---------- */
const signCSS = `
body{background:var(--paper);height:900px}
.wrap{display:grid;grid-template-columns:600px 1fr;height:900px;padding:16px}
.form{display:flex;flex-direction:column;padding:28px 72px 28px 56px}
.form .mid{margin:auto 0;width:420px}
h1{font-size:44px;font-weight:500;letter-spacing:-.05em;line-height:1.02}
.lede{color:var(--mute);font-size:15px;margin:14px 0 30px;max-width:380px}
.tabs{display:flex;gap:4px;padding:4px;border-radius:99px;background:rgba(12,12,13,.05);margin-bottom:26px}
.tabs span{flex:1;height:38px;border-radius:99px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:500;font-size:14px;color:var(--mute)}
.tabs span.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(12,12,13,.08),0 6px 16px -8px rgba(12,12,13,.2)}
.f{margin-bottom:18px}
.f .lb{display:flex;justify-content:space-between;font-size:13.5px;font-weight:500;margin-bottom:8px}
.f .lb a{color:var(--sigdeep);font-weight:500;text-decoration:none}
.in{display:flex;align-items:center;gap:12px;height:54px;padding:0 16px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1px var(--line2);color:var(--mute2);font-size:15px}
.in.focus{box-shadow:inset 0 0 0 1.5px var(--sig),0 0 0 5px rgba(255,90,31,.14);color:var(--ink)}
.in.focus svg{color:var(--sig)}
.in .val{color:var(--ink)}.in .caret{width:1.5px;height:20px;background:var(--sig);margin-left:-10px}
.in .end{margin-left:auto;color:var(--mute)}
.dots{letter-spacing:.2em;color:var(--ink);font-size:18px}
.keep{display:flex;align-items:center;gap:10px;font-size:13.5px;color:var(--mute);margin:4px 0 26px}
.keep i{width:18px;height:18px;border-radius:6px;background:var(--ink);display:flex;align-items:center;justify-content:center;color:#fff}
.alt{margin-top:22px;font-size:14px;color:var(--mute)}.alt a{color:var(--ink);font-weight:500;text-decoration:none;border-bottom:1.5px solid var(--sig)}
.foot{display:flex;justify-content:space-between;color:var(--mute2);font-size:12px}
.art{position:relative;border-radius:32px;background:var(--ink);overflow:hidden;color:#fff}
.glow{position:absolute;left:-10%;right:-10%;bottom:-38%;height:80%;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.85) 0%,rgba(255,90,31,.35) 38%,rgba(255,90,31,0) 72%)}
.gridbg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:56px 56px}
.art .copy{position:absolute;left:56px;bottom:52px;right:56px}
.art h2{font-size:40px;font-weight:500;letter-spacing:-.05em;line-height:1.04;max-width:520px}
.art h2 span{color:rgba(255,255,255,.5)}
.art .top{position:absolute;left:56px;top:48px;right:56px;display:flex;justify-content:space-between;align-items:center}
.card{position:absolute;border-radius:24px;background:#fff;color:var(--ink);box-shadow:0 40px 80px -30px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08)}
.c1{left:96px;top:150px;width:380px;padding:22px 24px 0;overflow:hidden}
.c1 .hd{display:flex;align-items:center;color:var(--mute);font-size:13px;font-weight:500}
.c1 .hd .chip{margin-left:auto}
.c1 .big{font-size:52px;font-weight:300;letter-spacing:-.055em;line-height:1;margin-top:14px}
.c1 .big sup{font-size:15px;font-weight:500;color:var(--mute);vertical-align:top;position:relative;top:8px;margin-right:6px;letter-spacing:0}
.c1 .big span{color:var(--mute2)}
.c2{left:400px;top:262px;width:330px;padding:16px;border-radius:22px;background:var(--ink2);color:#fff;box-shadow:0 40px 80px -30px rgba(0,0,0,.8),inset 0 0 0 1px rgba(255,255,255,.1)}
.c2 .who{display:flex;align-items:center;gap:10px;font-size:13px}.c2 .who small{color:rgba(255,255,255,.5);display:block;font-size:11.5px}
.bub{margin-top:12px;padding:10px 13px;border-radius:16px 16px 16px 6px;background:rgba(255,255,255,.08);font-size:13.5px;line-height:1.4}
.bub.me{margin-left:40px;border-radius:16px 16px 6px 16px;background:#fff;color:var(--ink)}
.c3{left:180px;top:470px;display:flex;align-items:center;gap:12px;padding:12px 18px 12px 12px;border-radius:999px}
.c3 .ok{width:36px;height:36px;border-radius:99px;background:#E5F3EA;color:#16703A;display:flex;align-items:center;justify-content:center}
.c3 b{display:block;font-size:14px;font-weight:500}.c3 small{color:var(--mute);font-size:12px}
`;

const signin = page(
  'Flowdesk · Sign in',
  signCSS,
  `<div class="wrap">
<section class="form">
  ${logo(28, 19)}
  <div class="mid">
    <h1>Sign in to your desk.</h1>
    <p class="lede">Owners sign in with email. Staff use the phone number the owner added to the team.</p>
    <div class="tabs"><span class="on">${ic('team', 16)}Business owner</span><span>${ic('phone', 16)}Staff member</span></div>
    <div class="f"><div class="lb">Email</div><div class="in focus">${ic('mail', 18)}<span class="val">ama@amascloset.com</span><span class="caret"></span></div></div>
    <div class="f"><div class="lb">Password <a>Forgot it?</a></div><div class="in">${ic('lock', 18)}<span class="dots">••••••••••</span><span class="end">${ic('eye', 18)}</span></div></div>
    <div class="keep"><i>${ic('check', 12, 2.5)}</i>Keep me signed in on this device</div>
    ${btn('Sign in', 'ink', { icon: 'right', full: true })}
    <p class="alt">New to Flowdesk? <a>Start a 14-day trial</a></p>
  </div>
  <div class="foot"><span>© 2026 Flowdesk</span><span>Privacy · Terms</span></div>
</section>
<section class="art"><div class="gridbg"></div><div class="glow"></div>
  <div class="top"><span class="eyebrow" style="background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)"><b></b>Your shop, while you were away</span><span class="mono" style="font-size:12px;color:rgba(255,255,255,.5)">08:00 → 10:12</span></div>
  <div class="card c1"><div class="hd">Takings today ${chip('Paid 19 of 23', 'c-done')}</div>
    <div class="big num"><sup>GHS</sup>4,820<span>.00</span></div>
    <div style="margin:18px -24px 0">${line(takings, 380, 78, { id: 'sg' })}</div></div>
  <div class="card c2"><div class="who">${av('KM', 30, 0)}<div>Kwame Mensah<small>WhatsApp · answered by the assistant</small></div></div>
    <div class="bub">Do you still have the black sneakers in 42?</div>
    <div class="bub me">Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25. Shall I send a payment link?</div></div>
  <div class="card c3"><span class="ok">${ic('check', 18, 2)}</span><div><b>Order #1042 paid</b><small>GHS 405.00 · MTN MoMo</small></div></div>
  <div class="copy"><h2>Every chat, order and cedi. <span>One desk, whoever is on shift.</span></h2></div>
</section></div>`,
);
out('signin.html', signin);
console.log('ok');
