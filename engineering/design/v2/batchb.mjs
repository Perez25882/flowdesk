// Batch B mocks: register, setup, orders (list + drawer), messages. Run: node batchb.mjs
import { writeFileSync } from 'node:fs';
import { ic, logo, btn, status, chip, av, page } from './kit.mjs';
import { sidebar, shellCSS } from './shell.mjs';

const out = (f, html) => writeFileSync(new URL(f, import.meta.url), html);
const ini = (n) => n.split(' ').map((w) => w[0]).join('');

/* ---------- Split auth layout (register) ---------- */
const authCSS = `
body{height:900px}
.wrap{display:grid;grid-template-columns:600px 1fr;height:900px;padding:16px}
.form{display:flex;flex-direction:column;padding:28px 72px 28px 56px}
.mid{margin:auto 0;width:440px}
h1{font-size:44px;font-weight:500;letter-spacing:-.05em;line-height:1.02}
.lede{color:var(--mute);font-size:15px;margin:12px 0 26px;max-width:400px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.f{margin-bottom:14px}.f .lb{display:flex;justify-content:space-between;font-size:13.5px;font-weight:500;margin-bottom:7px}.f .lb small{color:var(--mute);font-weight:400;font-size:12.5px}
.in{display:flex;align-items:center;gap:11px;height:50px;padding:0 15px;border-radius:15px;background:#fff;box-shadow:inset 0 0 0 1px var(--line2);color:var(--ink);font-size:15px}
.in svg{color:var(--mute)}.in .ph{color:var(--mute2)}
.in.focus{box-shadow:inset 0 0 0 1.5px var(--sig),0 0 0 5px rgba(255,90,31,.14)}.in.focus svg{color:var(--sig)}
.cc{display:flex;align-items:center;gap:6px;padding-right:11px;border-right:1px solid var(--line2);font-weight:500}
.str{display:flex;gap:5px;margin-top:9px}.str i{flex:1;height:4px;border-radius:9px;background:var(--paper2)}.str i.on{background:#3FA66A}
.str+small{display:block;margin-top:6px;font-size:12px;color:#16703A}
.terms{font-size:12.5px;color:var(--mute);margin:16px 0 20px}.terms a{color:var(--ink);text-decoration:underline}
.alt{margin-top:20px;font-size:14px;color:var(--mute)}.alt a{color:var(--ink);font-weight:500;border-bottom:1.5px solid var(--sig)}
.foot{display:flex;justify-content:space-between;color:var(--mute2);font-size:12px}
.art{position:relative;border-radius:32px;background:var(--ink);overflow:hidden;color:#fff}
.glow{position:absolute;left:-20%;right:-20%;bottom:-45%;height:85%;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.85) 0%,rgba(255,90,31,.35) 38%,rgba(255,90,31,0) 72%)}
.gridbg{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:56px 56px}
.art .copy{position:absolute;left:56px;bottom:52px;right:56px}
.art h2{font-size:40px;font-weight:500;letter-spacing:-.05em;line-height:1.04;max-width:540px}.art h2 span{color:rgba(255,255,255,.5)}
.list{position:absolute;left:120px;top:96px;width:440px;padding:8px;border-radius:30px;background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 50px 90px -30px rgba(0,0,0,.7)}
.list .core{padding:22px 22px 10px;color:var(--ink)}
.list .hd{display:flex;align-items:center;justify-content:space-between}.list .hd b{font-size:17px;font-weight:600;letter-spacing:-.03em}
.bar{height:6px;border-radius:9px;background:var(--paper2);margin:14px 0 8px;overflow:hidden}.bar i{display:block;width:34%;height:100%;background:var(--sig);border-radius:9px}
.st{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.st .dot{width:26px;height:26px;border-radius:99px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1.5px var(--line2);color:var(--mute);font-size:11px;flex:none}
.st.done .dot{background:#E5F3EA;color:#16703A;box-shadow:none}.st.now .dot{background:var(--sig);color:#fff;box-shadow:0 0 0 5px rgba(255,90,31,.15)}
.st b{display:block;font-size:14px;font-weight:500}.st small{color:var(--mute);font-size:12.5px}.st.done b{color:var(--mute);text-decoration:line-through}
.st .chip{margin-left:auto}
`;
const step = (state, n, title, why, tag = '') => `<div class="st ${state}"><span class="dot mono">${state === 'done' ? ic('check', 14, 2.2) : n}</span><div><b>${title}</b><small>${why}</small></div>${tag}</div>`;
const STEPS = [
  ['Choose how you work', 'Show the workspaces your business uses.'],
  ['Confirm business details', 'Your business name and contact details.'],
  ['Add products and prices', 'Give your team current prices and stock.'],
  ['Set hours and customer terms', 'Delivery zones, returns and opening hours.'],
  ['Customer messaging', 'Connect the WhatsApp number customers use.'],
  ['Online payments', 'Paystack, for Mobile Money and cards.'],
];

out('register.html', page('Flowdesk · Start your trial', authCSS, `<div class="wrap">
<section class="form">${logo(28, 19)}
 <div class="mid">
  <span class="eyebrow" style="background:var(--sigtint);color:var(--sigdeep);margin-bottom:18px"><b></b>14 days free</span>
  <h1>Open your desk.</h1>
  <p class="lede">You'll be taking orders in the chat this afternoon. You pick a plan before the trial ends.</p>
  <div class="two">
   <div class="f"><div class="lb">Your name</div><div class="in">Ama Serwaa</div></div>
   <div class="f"><div class="lb">Business name</div><div class="in focus">Ama's Closet<span style="width:1.5px;height:20px;background:var(--sig);margin-left:-8px"></span></div></div>
  </div>
  <div class="f"><div class="lb">Email</div><div class="in">${ic('mail', 18)}ama@amascloset.com</div></div>
  <div class="f"><div class="lb">Phone number <small>For sign-in codes and order alerts</small></div><div class="in"><span class="cc">GH +233</span><span class="ph mono">24 418 7702</span></div></div>
  <div class="f"><div class="lb">Password</div><div class="in">${ic('lock', 18)}<span style="letter-spacing:.2em;font-size:18px">•••••••••••</span><span style="margin-left:auto;color:var(--mute)">${ic('eye', 18)}</span></div>
   <div class="str"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div><small>Strong enough</small></div>
  <p class="terms">By creating a shop you agree to the <a>Terms</a> and <a>Privacy policy</a>.</p>
  ${btn('Create my shop', 'sig', { icon: 'right', full: true })}
  <p class="alt">Already have a desk? <a>Sign in</a></p>
 </div>
 <div class="foot"><span>© 2026 Flowdesk</span><span>Privacy · Terms</span></div>
</section>
<section class="art"><div class="gridbg"></div><div class="glow"></div>
 <div class="list"><div class="core">
  <div class="hd"><b>Your first afternoon</b><span class="mono" style="font-size:12px;color:var(--mute)">2 OF 6</span></div>
  <div class="bar"><i></i></div>
  ${step('done', 1, STEPS[0][0], 'Retail and online sales')}
  ${step('done', 2, STEPS[1][0], "Ama's Closet · Accra")}
  ${step('now', 3, ...STEPS[2], chip('Next', 'c-sig'))}
  ${step('', 4, ...STEPS[3])}
  ${step('', 5, ...STEPS[4], chip('Optional', 'c-proc'))}
  ${step('', 6, ...STEPS[5], chip('Optional', 'c-proc'))}
 </div></div>
 <div class="copy"><h2>Six steps, one afternoon. <span>Then the assistant takes the first order.</span></h2></div>
</section></div>`));

/* ---------- Setup (onboarding step 1) ---------- */
const TYPES = [
  ['box', 'Retail and online sales', 'Sell items from a catalogue and fulfil orders.', 'Orders, products, delivery zones'],
  ['sliders', 'Custom orders', 'Quote made-to-order work before confirming orders.', 'Quotes, orders, deposits'],
  ['calendar', 'Appointments and repairs', 'Schedule visits, assign staff and take deposits.', 'Bookings, staff, deposits'],
  ['users', 'Consultations and professional services', 'Qualify inquiries and reserve appointments.', 'Enquiries, bookings'],
];
out('setup.html', page('Flowdesk · Set up your shop', `
body{height:900px}
.bar{display:flex;align-items:center;height:76px;padding:0 40px}
.bar .prog{display:flex;align-items:center;gap:14px;margin:0 auto;font-size:13px;color:var(--mute)}
.bar .prog .tr{width:280px;height:6px;border-radius:9px;background:var(--paper2);overflow:hidden}.bar .prog .tr i{display:block;width:17%;height:100%;background:var(--sig)}
.lay{display:grid;grid-template-columns:330px 1fr;gap:56px;padding:40px 96px 0 72px}
.rail .st{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;margin-bottom:4px}
.rail .st .dot{width:28px;height:28px;border-radius:99px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1.5px var(--line2);color:var(--mute);font-size:11.5px;flex:none}
.rail .st b{display:block;font-weight:500;font-size:14.5px}.rail .st small{color:var(--mute);font-size:12.5px}
.rail .st.now{background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05),0 16px 30px -22px rgba(12,12,13,.35)}
.rail .st.now .dot{background:var(--sig);color:#fff;box-shadow:0 0 0 5px rgba(255,90,31,.15)}
.rail .st .chip{margin-left:auto}
h1{font-size:52px;font-weight:500;letter-spacing:-.055em;line-height:1}
.lede{color:var(--mute);font-size:16px;margin:14px 0 34px;max-width:520px}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.op{position:relative;padding:24px;border-radius:24px;background:#fff;box-shadow:inset 0 0 0 1px var(--line),0 1px 2px rgba(12,12,13,.04)}
.op .ico{width:46px;height:46px;border-radius:14px;background:var(--paper);display:flex;align-items:center;justify-content:center}
.op h4{font-size:18px;font-weight:600;letter-spacing:-.03em;margin:18px 0 6px}
.op p{color:var(--mute);font-size:14px}
.op .gets{margin-top:16px;padding-top:14px;border-top:1px dashed var(--line2);font-size:12.5px;color:var(--mute)}.op .gets b{color:var(--ink);font-weight:500}
.op .tick{position:absolute;right:20px;top:20px;width:26px;height:26px;border-radius:99px;box-shadow:inset 0 0 0 1.5px var(--line2)}
.op.on{box-shadow:inset 0 0 0 2px var(--ink),0 24px 40px -28px rgba(12,12,13,.5)}
.op.on .ico{background:var(--ink);color:#fff}
.op.on .tick{background:var(--sig);box-shadow:0 0 0 5px rgba(255,90,31,.15);color:#fff;display:flex;align-items:center;justify-content:center}
.acts{display:flex;align-items:center;justify-content:space-between;margin-top:30px}
.acts small{color:var(--mute);font-size:13.5px}
`, `<div class="bar">${logo(28, 19)}<div class="prog"><span class="mono">STEP 1 OF 6</span><span class="tr"><i></i></span></div><span style="font-size:14px;color:var(--mute)">Save and finish later</span></div>
<div class="lay">
 <div class="rail">${STEPS.map(([t, w], i) => `<div class="st${i === 0 ? ' now' : ''}"><span class="dot mono">${i + 1}</span><div><b>${t}</b><small>${w}</small></div>${i > 3 ? chip('Optional', 'c-proc') : ''}</div>`).join('')}</div>
 <div>
  <h1>How does your<br>business work?</h1>
  <p class="lede">Pick the closest. It decides which workspaces you see and what the assistant asks your customers. You can add more later.</p>
  <div class="opts">${TYPES.map(([i, t, d, g], k) => `<div class="op${k === 0 ? ' on' : ''}"><span class="tick">${k === 0 ? ic('check', 14, 2.2) : ''}</span><span class="ico">${ic(i, 22)}</span><h4>${t}</h4><p>${d}</p><div class="gets">You get <b>${g}</b></div></div>`).join('')}</div>
  <div class="acts"><small>You can change this in Settings.</small>${btn('Continue', 'ink', { icon: 'right' })}</div>
 </div>
</div>`));

/* ---------- Orders: list + drawer ---------- */
const ORD = [
  ['1049', 'Kojo Asante', 'Shea body butter', 'Madina', 'Unpaid', 'c-canc', 'pending', '95.00', '10:31', 2],
  ['1048', 'Akua Mensah', 'Head wrap × 2', 'Tema', 'Link sent', 'c-sig', 'pending', '120.00', '10:20', 5],
  ['1047', 'Abena Owusu', 'Kente tote, Beaded earrings', 'Spintex', 'Paid · MoMo', 'c-done', 'processing', '260.00', '10:12', 1],
  ['1046', 'Yaw Boateng', 'Wax print shirt, size L', 'Osu', 'Link sent', 'c-sig', 'pending', '185.00', '09:58', 3],
  ['1045', 'Efua Asante', 'Leather sandals × 2, Head wrap', 'Airport', 'Paid · Card', 'c-done', 'fulfilled', '540.00', '09:31', 4],
  ['1044', 'Kojo Amponsah', 'Shea body butter', 'Adenta', 'Paid · MoMo', 'c-done', 'fulfilled', '95.00', '09:12', 2],
  ['1043', 'Akosua Darko', 'Ankara dress, size 10', 'Kasoa', 'Unpaid', 'c-canc', 'cancelled', '320.00', '08:47', 5],
  ['1042', 'Kwame Mensah', 'Black sneakers, size 42', 'East Legon', 'Paid · MoMo', 'c-done', 'processing', '405.00', '08:20', 0],
  ['1041', 'Nana Adjei', 'Beaded earrings × 3', 'Pick-up', 'Paid · MoMo', 'c-done', 'fulfilled', '150.00', 'Yesterday', 2],
  ['1040', 'Esi Quaye', 'Ankara dress, size 12', 'Dansoman', 'Paid · Card', 'c-done', 'fulfilled', '320.00', 'Yesterday', 4],
];
const oRow = ([id, n, it, z, p, pc, s, a, t, tone]) => `<tr${id === '1042' ? ' class="sel"' : ''}><td><span class="cb"></span></td><td class="mono oid">#${id}</td>
<td><div class="who">${av(ini(n), 28, tone)}<div><b>${n}</b><small>${it}</small></div></div></td><td class="z">${ic('truck', 14)}${z}</td>
<td>${chip(p, pc)}</td><td>${status(s)}</td><td class="r num"><b>GHS ${a}</b></td><td class="r mono t">${t}</td></tr>`;

const tl = (state, title, sub, time) => `<div class="tl ${state}"><span class="d">${state === 'done' ? ic('check', 12, 2.4) : ''}</span><div><b>${title}</b><small>${sub}</small></div><span class="mono">${time}</span></div>`;

out('orders.html', page('Flowdesk · Orders', shellCSS + `
.tools{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.tools .pillin{width:280px}
.fbtn{display:flex;align-items:center;gap:8px;height:42px;padding:0 15px;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px var(--line);font-weight:500;font-size:13.5px}
.fbtn em{font-style:normal;font-size:11px;padding:1px 7px;border-radius:99px;background:var(--ink);color:#fff}
.tbl{padding:8px;border-radius:28px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
.tbl .core{padding:4px 8px}
table{width:100%;border-collapse:collapse}
th{font-family:"Geist Mono";font-weight:400;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute2);text-align:left;padding:12px;border-bottom:1px solid var(--line)}
td{padding:11px 12px;border-bottom:1px solid var(--line);white-space:nowrap}tr:last-child td{border:0}
tr.sel td{background:var(--sigtint)}tr.sel td:first-child{border-radius:12px 0 0 12px}tr.sel td:last-child{border-radius:0 12px 12px 0}
.cb{display:block;width:16px;height:16px;border-radius:5px;box-shadow:inset 0 0 0 1.5px var(--line2)}
.r{text-align:right}.oid{font-size:12.5px;color:var(--mute)}.t{color:var(--mute2);font-size:12px}
.who{display:flex;align-items:center;gap:11px}.who b{display:block;font-weight:500}.who small{display:block;color:var(--mute);font-size:12.5px}
.z{color:var(--mute);font-size:13px}.z svg{vertical-align:-2px;margin-right:6px}
td b{font-weight:500}
.scrim{position:absolute;inset:0 -28px 0 -12px;background:rgba(12,12,13,.28)}
.drawer{position:absolute;right:12px;top:12px;bottom:12px;width:500px;padding:8px;border-radius:32px;background:rgba(255,255,255,.4);box-shadow:inset 0 0 0 1px rgba(255,255,255,.6),0 40px 90px -20px rgba(12,12,13,.5)}
.drawer .core{height:100%;border-radius:25px;padding:24px 26px;display:flex;flex-direction:column;overflow:hidden}
.dh{display:flex;align-items:center;gap:10px}.dh .x{margin-left:auto;width:36px;height:36px;border-radius:99px;background:var(--paper);display:flex;align-items:center;justify-content:center;font-size:18px;color:var(--mute)}
.dt{font-size:34px;font-weight:500;letter-spacing:-.05em;margin:14px 0 4px}
.cust{display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px;background:var(--paper);margin:18px 0}
.cust b{display:block;font-weight:500}.cust small{color:var(--mute);font-size:12.5px}.cust .msg{margin-left:auto}
.li{display:flex;justify-content:space-between;padding:9px 0;font-size:14px}.li.m{color:var(--mute)}
.tot{display:flex;justify-content:space-between;align-items:baseline;padding-top:12px;margin-top:4px;border-top:1px dashed var(--line2)}
.tot b{font-size:30px;font-weight:300;letter-spacing:-.05em}
.sh{margin:22px 0 10px}
.tl{display:grid;grid-template-columns:22px 1fr auto;gap:12px;padding:0 0 16px;position:relative}
.tl .d{width:22px;height:22px;border-radius:99px;box-shadow:inset 0 0 0 1.5px var(--line2);display:flex;align-items:center;justify-content:center;background:#fff;z-index:1}
.tl.done .d{background:#3FA66A;color:#fff;box-shadow:none}.tl.now .d{box-shadow:inset 0 0 0 6px var(--sig)}
.tl:not(:last-child)::before{content:"";position:absolute;left:10.5px;top:22px;bottom:0;width:1px;background:var(--line2)}
.tl b{display:block;font-weight:500;font-size:14px}.tl small{color:var(--mute);font-size:12.5px}.tl .mono{font-size:11.5px;color:var(--mute2)}
.dacts{margin-top:auto;display:flex;gap:10px;padding-top:16px;border-top:1px solid var(--line)}
`, `<div class="app">${sidebar('Orders')}<main class="main">
 <div class="top"><h1>Orders</h1><span class="cnt mono">23 TODAY</span><span style="margin-left:auto"></span><div class="seg"><span>Board</span><span class="on">List</span></div>${btn('New order', 'ink', { icon: 'plus', sm: true })}</div>
 <div class="tools"><div class="seg"><span class="on">All <em>23</em></span><span>Pending <em>6</em></span><span>Unpaid <em class="hot">4</em></span><span>To deliver <em>5</em></span><span>Done</span></div>
  <span style="margin-left:auto"></span><div class="pillin">${ic('search', 17)}<span>Search name, order or phone</span></div><span class="fbtn">${ic('filter', 16)}Filters <em>1</em></span></div>
 <div class="tbl"><div class="core"><table><thead><tr><th></th><th>Order</th><th>Customer</th><th>Delivery</th><th>Payment</th><th>Status</th><th class="r">Total</th><th class="r">Placed</th></tr></thead>
 <tbody>${ORD.map(oRow).join('')}</tbody></table></div></div>
 <div class="scrim"></div>
 <aside class="drawer"><div class="core">
  <div class="dh"><span class="mono" style="font-size:12px;color:var(--mute)">ORDER #1042 · 08:20 TODAY</span><span class="x">×</span></div>
  <div class="dt">Black sneakers</div>
  <div style="display:flex;gap:6px">${status('processing')}${chip('Paid · MoMo', 'c-done')}${chip('Taken by assistant', 'c-proc')}</div>
  <div class="cust">${av('KM', 40, 0)}<div><b>Kwame Mensah</b><small class="mono">024 551 3302 · 4th order</small></div><span class="msg">${btn('Message', 'line', { icon: 'chat', sm: true })}</span></div>
  <div class="li"><span>Black sneakers · size 42 × 1</span><span class="num">GHS 380.00</span></div>
  <div class="li m"><span>Delivery · East Legon, Lagos Avenue</span><span class="num">GHS 25.00</span></div>
  <div class="tot"><span style="font-weight:500">Total</span><b class="num">GHS 405.00</b></div>
  <div class="label sh">Timeline</div>
  ${tl('done', 'Order taken in chat', 'The assistant confirmed size and delivery zone', '08:20')}
  ${tl('done', 'Payment link sent', 'Paystack · Mobile Money or card', '08:21')}
  ${tl('done', 'Paid', 'GHS 405.00 · MTN MoMo · ref FLW-1042', '08:24')}
  ${tl('now', 'Out for delivery', 'Assign a rider or mark it fulfilled', 'Now')}
  <div class="dacts">${btn('Mark fulfilled', 'ink', { icon: 'check', full: true })}${btn('More', 'line', { icon: 'dots' })}</div>
 </div></aside>
</main></div>`));

/* ---------- Messages: inbox + thread + context ---------- */
const CONV = [
  ['Efua Asante', 4, 'Can you do GHS 300 for the two pairs?', '2m', 'Below your floor price', true, true],
  ['Yaw Boateng', 3, 'Three days and my parcel hasn’t come', '14m', 'Delivery complaint', true],
  ['Nana Adjei', 2, 'Do you sell wholesale to shops in Kumasi?', '31m', 'Not in your answers', true],
  ['Kwame Mensah', 0, 'Assistant: Your order is on its way 🚚', '40m', ''],
  ['Abena Owusu', 1, 'Thank you! Received it this morning', '1h', ''],
  ['Kojo Asante', 2, 'Assistant: Here is your payment link', '2h', ''],
  ['Akua Mensah', 5, 'Is the head wrap available in green?', '3h', ''],
];
const conv = ([n, t, m, w, tag, hot, on]) => `<div class="cv${on ? ' on' : ''}">${av(ini(n), 40, t)}<div class="cx"><div class="cr"><b>${n}</b><span class="mono">${w}</span></div><small>${m}</small>${tag ? `<span class="chip c-sig" style="margin-top:7px;height:22px;font-size:11.5px"><i></i>${tag}</span>` : ''}</div></div>`;

out('messages.html', page('Flowdesk · Messages', shellCSS + `
.main{padding:16px 16px 16px 8px}
.mw{display:grid;grid-template-columns:330px 1fr 280px;height:968px;gap:0;border-radius:28px;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(12,12,13,.04),0 30px 60px -40px rgba(12,12,13,.3)}
.ib{border-right:1px solid var(--line);display:flex;flex-direction:column}
.ib-h{padding:22px 20px 14px}.ib-h h1{font-size:26px;font-weight:500;letter-spacing:-.045em;margin-bottom:14px}
.ib-h .pillin{background:var(--paper);box-shadow:none;margin-top:12px}
.cv{display:flex;gap:12px;padding:14px 20px;border-top:1px solid var(--line)}
.cv.on{background:var(--sigtint);box-shadow:inset 3px 0 0 var(--sig)}
.cx{flex:1;min-width:0}.cr{display:flex;justify-content:space-between}.cr b{font-weight:500;font-size:14px}.cr span{font-size:11px;color:var(--mute2)}
.cx small{display:block;color:var(--mute);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.grp{padding:14px 20px 8px;border-top:1px solid var(--line)}
.th{display:flex;flex-direction:column;background:#F7F6F3;min-width:0}
.th-h{display:flex;align-items:center;gap:12px;padding:16px 22px;background:#fff;border-bottom:1px solid var(--line)}
.th-h b{display:block;white-space:nowrap;font-size:15px;font-weight:600;letter-spacing:-.02em}.th-h small{color:var(--mute);font-size:12.5px}
.th-h .acts{margin-left:auto;display:flex;gap:8px}
.hand{display:flex;align-items:center;gap:12px;margin:16px 22px 0;padding:12px 14px;border-radius:18px;background:var(--ink);color:#fff}
.hand .i{width:34px;height:34px;border-radius:11px;background:var(--sig);display:flex;align-items:center;justify-content:center;flex:none}
.hand b{display:block;font-weight:500;font-size:14px}.hand small{color:rgba(255,255,255,.6);font-size:12.5px}.hand .btn{margin-left:auto}
.feed{flex:1;padding:20px 22px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.45}
.day{align-self:center;font-size:11px;color:var(--mute2);margin:4px 0}
.b{max-width:400px;padding:10px 14px;border-radius:18px 18px 18px 6px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.06)}
.b.me{align-self:flex-end;background:var(--ink);color:#fff;border-radius:18px 18px 6px 18px}
.b .who{display:flex;align-items:center;gap:5px;font-size:11px;color:rgba(255,255,255,.55);margin-bottom:3px}
.b time{display:block;font-family:"Geist Mono";font-size:10px;opacity:.5;margin-top:4px;text-align:right}
.sys{align-self:center;display:flex;align-items:center;gap:7px;height:28px;padding:0 12px;border-radius:99px;background:var(--sigtint);color:var(--sigdeep);font-size:12px;font-weight:500}
.comp{margin:0 22px 20px;padding:8px;border-radius:24px;background:#fff;box-shadow:0 0 0 1px var(--line2),0 0 0 5px rgba(255,90,31,.1)}
.comp .txt{padding:8px 10px 14px;font-size:14.5px}.comp .txt span{display:inline-block;width:1.5px;height:18px;background:var(--sig);vertical-align:-3px}
.comp .row{display:flex;align-items:center;gap:6px}
.sug{height:30px;padding:0 12px;border-radius:99px;background:var(--paper);font-size:12.5px;display:flex;align-items:center;gap:6px;color:#4A4945}
.cx2{border-left:1px solid var(--line);padding:22px 20px;display:flex;flex-direction:column;gap:18px}
.pf{text-align:center}.pf b{display:block;font-size:17px;font-weight:600;letter-spacing:-.03em;margin-top:10px}.pf small{color:var(--mute);font-size:12.5px}
.kv{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kv div{padding:12px;border-radius:14px;background:var(--paper)}
.kv b{display:block;font-size:20px;font-weight:400;letter-spacing:-.04em;margin-top:2px}
.lo{padding:14px;border-radius:16px;box-shadow:inset 0 0 0 1px var(--line);font-size:13.5px}
.lo .r{display:flex;justify-content:space-between;margin-top:6px;color:var(--mute)}
.note{padding:12px 14px;border-radius:14px;background:#FDF1DF;color:#6F3B05;font-size:13px}
`, `<div class="app">${sidebar('Messages')}<main class="main"><div class="mw">
 <section class="ib"><div class="ib-h"><h1>Messages</h1>
  <div class="seg"><span>All <em>48</em></span><span class="on">Needs you <em class="hot">3</em></span><span>Assistant</span></div>
  <div class="pillin">${ic('search', 17)}<span>Search customers</span></div></div>
  ${CONV.slice(0, 3).map(conv).join('')}
  <div class="grp label">Handled by the assistant</div>
  ${CONV.slice(3).map(conv).join('')}
 </section>
 <section class="th">
  <div class="th-h">${av('EA', 40, 4)}<div><b>Efua Asante</b><small>WhatsApp · <span class="mono">020 117 4458</span></small></div>
   <div class="acts">${btn('Order', 'line', { icon: 'plus', sm: true })}${btn('Hand back', 'ink', { icon: 'spark', sm: true })}</div></div>
  <div class="hand"><span class="i">${ic('bell', 18)}</span><div><b>The assistant paused and passed this chat to you</b><small>Efua asked for GHS 300 for two pairs. Your floor price is GHS 340.</small></div></div>
  <div class="feed">
   <span class="day mono">TODAY</span>
   <div class="b">Hello, I saw the leather sandals on your status. Do you have size 39 and 40?<time>10:02</time></div>
   <div class="b me"><div class="who">${ic('spark', 12)}Assistant</div>Yes, both sizes are in stock. They're GHS 190 a pair. Delivery to Airport Residential is GHS 25.<time>10:02</time></div>
   <div class="b">I want two pairs. Can you do GHS 300 for the two?<time>10:05</time></div>
   <div class="sys">${ic('spark', 13)}Assistant paused · below your floor price</div>
  </div>
  <div class="comp"><div class="txt">I can do GHS 350 for both, with free delivery<span></span></div>
   <div class="row"><span class="sug">${ic('card', 14)}Send payment link</span><span class="sug">${ic('box', 14)}Share product</span><span style="margin-left:auto">${btn('Send', 'sig', { icon: 'send', sm: true })}</span></div></div>
 </section>
 <aside class="cx2">
  <div class="pf">${av('EA', 64, 4)}<b>Efua Asante</b><small>Airport Residential · customer since March</small></div>
  <div class="kv"><div><span class="label">Orders</span><b class="num">6</b></div><div><span class="label">Spent</span><b class="num">GHS 1,880</b></div></div>
  <div><div class="label" style="margin-bottom:8px">Last order</div>
   <div class="lo"><div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="font-size:12px;color:var(--mute)">#1045</span>${status('fulfilled')}</div>
   <div class="r"><span>Leather sandals × 2, Head wrap</span></div><div class="r" style="color:var(--ink);font-weight:500"><span>Paid · Card</span><span class="num">GHS 540.00</span></div></div></div>
  <div><div class="label" style="margin-bottom:8px">Note from your team</div><div class="note">Repeat customer. Ama is fine with a small discount on 2+ items.</div></div>
 </aside>
</div></main></div>`));
console.log('ok');
