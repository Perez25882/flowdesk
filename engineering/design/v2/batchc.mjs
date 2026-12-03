// Batch C mocks: customers (list + profile), bookings, products, payments. Run: node batchc.mjs
import { writeFileSync } from 'node:fs';
import { ic, btn, status, chip, av, bars, page } from './kit.mjs';
import { sidebar, shellCSS } from './shell.mjs';

const out = (f, html) => writeFileSync(new URL(f, import.meta.url), html);
const ini = (n) => n.split(' ').map((w) => w[0]).join('');
const app = (active, body) => `<div class="app">${sidebar(active)}<main class="main">${body}</main></div>`;
const top = (title, count, right) => `<div class="top"><h1>${title}</h1><span class="cnt mono">${count}</span><span style="margin-left:auto"></span>${right}</div>`;

const common = shellCSS + `
.card{border-radius:24px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.04),0 20px 40px -30px rgba(12,12,13,.3)}
.shellc{padding:8px;border-radius:30px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
table{width:100%;border-collapse:collapse}
th{font-family:"Geist Mono";font-weight:400;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute2);text-align:left;padding:12px 14px;border-bottom:1px solid var(--line)}
td{padding:12px 14px;border-bottom:1px solid var(--line);white-space:nowrap}tr:last-child td{border:0}
td b{font-weight:500}.r{text-align:right}.mu{color:var(--mute)}.t{color:var(--mute2);font-size:12px}
.who{display:flex;align-items:center;gap:11px}.who b{display:block;font-weight:500}.who small{display:block;color:var(--mute);font-size:12.5px}
.h3{font-size:17px;font-weight:600;letter-spacing:-.03em}
.big{font-size:44px;font-weight:300;letter-spacing:-.055em;line-height:1}
.big sup{font-size:14px;font-weight:500;color:var(--mute);vertical-align:top;position:relative;top:6px;margin-right:5px;letter-spacing:0}
`;

/* ---------- Customers: list + profile ---------- */
const CUS = [
  ['Efua Asante', 4, 'Regular', 6, '1,880', '2m'],
  ['Kwame Mensah', 0, 'Regular', 4, '1,265', '40m'],
  ['Abena Owusu', 1, '', 3, '610', '1h'],
  ['Yaw Boateng', 3, 'Owes GHS 185', 2, '370', '14m'],
  ['Nana Adjei', 2, 'Wholesale', 1, '150', '31m'],
  ['Akua Mensah', 5, '', 2, '240', '3h'],
  ['Kojo Amponsah', 2, 'Regular', 5, '520', 'Yesterday'],
  ['Esi Quaye', 4, '', 1, '320', 'Yesterday'],
  ['Akosua Darko', 5, 'Blocked', 1, '0', 'Mon'],
];
const tagCls = (t) => (t.startsWith('Owes') ? 'c-pend' : t === 'Blocked' ? 'c-canc' : t === 'Regular' ? 'c-done' : 'c-proc');
const crow = ([n, tone, tag, o, s, w], i) => `<div class="cr${i === 0 ? ' on' : ''}">${av(ini(n), 38, tone)}<div class="cx"><b>${n}</b><small>${o} orders · GHS ${s}</small></div><div class="ce"><span class="mono">${w}</span>${tag ? chip(tag, tagCls(tag)) : ''}</div></div>`;

out('customers.html', page('Flowdesk · Customers', common + `
.main{padding:16px 16px 16px 8px}
.cw{display:grid;grid-template-columns:380px 1fr;gap:14px;height:968px}
.list{display:flex;flex-direction:column;overflow:hidden}
.lh{padding:22px 20px 12px}.lh h1{font-size:26px;font-weight:500;letter-spacing:-.045em;margin-bottom:14px}
.lh .pillin{background:var(--paper);box-shadow:none;margin-top:12px}
.cr{display:flex;align-items:center;gap:12px;padding:13px 20px;border-top:1px solid var(--line)}
.cr.on{background:var(--sigtint);box-shadow:inset 3px 0 0 var(--sig)}
.cx{flex:1}.cx b{display:block;font-weight:500}.cx small{color:var(--mute);font-size:12.5px}
.ce{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.ce .mono{font-size:11px;color:var(--mute2)}.ce .chip{height:22px;font-size:11.5px}
.pro{overflow:hidden;display:flex;flex-direction:column}
.hero{position:relative;padding:28px 30px;background:var(--ink);color:#fff;border-radius:24px 24px 0 0;overflow:hidden}
.hero .g{position:absolute;right:-260px;top:-300px;width:760px;height:600px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.6),rgba(255,90,31,.15) 45%,rgba(255,90,31,0) 70%)}
.hrow{position:relative;display:flex;align-items:center;gap:18px}
.hrow h2{font-size:34px;font-weight:500;letter-spacing:-.05em}.hrow small{color:rgba(255,255,255,.6);font-size:13.5px}
.hrow .acts{margin-left:auto;display:flex;gap:8px}
.tags{position:relative;display:flex;gap:6px;margin-top:18px}
.stats{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:24px}
.stats div{padding:14px 16px;border-radius:16px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.stats span{font-family:"Geist Mono";font-size:10.5px;letter-spacing:.08em;color:rgba(255,255,255,.5)}
.stats b{display:block;font-size:26px;font-weight:300;letter-spacing:-.05em;margin-top:4px}
.body{display:grid;grid-template-columns:minmax(0,1fr) 270px;gap:24px;padding:24px 26px}.body td{white-space:normal;padding:11px 10px}
.sec{margin-bottom:22px}.sec .hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.treat{display:flex;flex-direction:column;gap:8px}
.tr{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:var(--paper);font-size:13.5px}
.tr b{font-weight:500;display:block}.tr small{color:var(--mute);font-size:12px}
.sw{margin-left:auto;width:38px;height:22px;border-radius:99px;background:var(--ink);position:relative;flex:none}.sw::after{content:"";position:absolute;right:3px;top:3px;width:16px;height:16px;border-radius:99px;background:#fff}
.sw.off{background:var(--paper2)}.sw.off::after{right:auto;left:3px}
.note{padding:14px;border-radius:14px;background:#FDF1DF;color:#6F3B05;font-size:13.5px;line-height:1.5}
`, app('Customers', `<div class="cw">
 <section class="card list"><div class="lh"><h1>Customers</h1>
  <div class="seg"><span class="on">All <em>214</em></span><span>Regulars</span><span>Owes money <em class="hot">3</em></span><span>Blocked</span></div>
  <div class="pillin">${ic('search', 17)}<span>Search name or phone</span></div></div>
  ${CUS.map(crow).join('')}</section>
 <section class="card pro">
  <div class="hero"><div class="g"></div>
   <div class="hrow">${av('EA', 64, 4)}<div><h2>Efua Asante</h2><small><span class="mono">020 117 4458</span> · Airport Residential · customer since March</small></div>
    <div class="acts">${btn('Open in WhatsApp', 'ghost', { icon: 'chat', sm: true })}${btn('New order', 'sig', { icon: 'plus', sm: true })}</div></div>
   <div class="tags">${chip('Regular customer', 'c-dark')}${chip('Prefers MoMo', 'c-dark')}${chip('Size 39–40', 'c-dark')}</div>
   <div class="stats"><div><span>ORDERS</span><b class="num">6</b></div><div><span>SPENT</span><b class="num">GHS 1,880</b></div><div><span>AVERAGE</span><b class="num">GHS 313</b></div><div><span>LAST ORDER</span><b>9 days</b></div></div>
  </div>
  <div class="body"><div>
   <div class="sec"><div class="hd"><span class="h3">Orders</span><span class="mu" style="font-size:13px">View all ${ic('right', 14)}</span></div>
    <table><thead><tr><th>Order</th><th>Items</th><th>Status</th><th class="r">Total</th></tr></thead><tbody>
    <tr><td class="mono mu">#1050</td><td>Leather sandals × 2</td><td>${chip('Draft from chat', 'c-sig')}</td><td class="r num"><b>GHS 350.00</b></td></tr>
    <tr><td class="mono mu">#1045</td><td>Leather sandals × 2, Head wrap</td><td>${status('fulfilled')}</td><td class="r num"><b>GHS 540.00</b></td></tr>
    <tr><td class="mono mu">#1021</td><td>Ankara dress, size 10</td><td>${status('fulfilled')}</td><td class="r num"><b>GHS 320.00</b></td></tr>
    <tr><td class="mono mu">#0998</td><td>Kente tote</td><td>${status('fulfilled')}</td><td class="r num"><b>GHS 210.00</b></td></tr>
    <tr><td class="mono mu">#0951</td><td>Beaded earrings × 3</td><td>${status('cancelled')}</td><td class="r num"><b>GHS 150.00</b></td></tr></tbody></table></div>
   <div class="sec"><div class="hd"><span class="h3">Spend, last 6 months</span></div>${bars([210, 0, 320, 150, 540, 350], 500, 90, { gap: 14, r: 8 })}
    <div style="display:flex;justify-content:space-between;color:var(--mute2);font-size:11px;margin-top:8px" class="mono"><span>JUL</span><span>AUG</span><span>SEP</span><span>OCT</span><span>NOV</span><span>DEC</span></div></div>
  </div><div>
   <div class="sec"><div class="hd"><span class="h3">How we treat them</span></div><div class="treat">
    <div class="tr"><div><b>Assistant can reply</b><small>Hands over when unsure</small></div><span class="sw"></span></div>
    <div class="tr"><div><b>Allow a small discount</b><small>Up to 5% on 2+ items</small></div><span class="sw"></span></div>
    <div class="tr"><div><b>Block this customer</b><small>Ignore new messages</small></div><span class="sw off"></span></div></div></div>
   <div class="sec"><div class="hd"><span class="h3">Notes</span></div><div class="note">Repeat customer. Ama is fine with a small discount on 2+ items. Delivers to the office on weekdays.</div></div>
  </div></div>
 </section></div>`)));

/* ---------- Bookings: day view by staff ---------- */
const HOURS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const H = 78; // px per hour
const blk = (start, mins, title, who, cls = '') => {
  const [h, m] = start.split(':').map(Number);
  return `<div class="bk ${cls}" style="top:${((h - 9) * 60 + m) * (H / 60)}px;height:${mins * (H / 60) - 6}px"><span class="mono">${start}</span><b>${title}</b><small>${who}</small></div>`;
};
const staffCol = (name, tone, role, blocks) => `<div class="sc"><div class="sh">${av(ini(name), 30, tone)}<div><b>${name}</b><small>${role}</small></div></div><div class="lane">${blocks.join('')}</div></div>`;

out('bookings.html', page('Flowdesk · Bookings', common + `
.cal{display:grid;grid-template-columns:1fr 320px;gap:16px}
.grid{padding:8px}.grid .card{padding:0 0 10px;overflow:hidden}
.days{display:flex;align-items:center;gap:6px;padding:16px 18px;border-bottom:1px solid var(--line)}
.day{width:58px;padding:8px 0;border-radius:14px;text-align:center;font-size:12px;color:var(--mute)}
.day b{display:block;font-size:19px;font-weight:500;color:var(--ink);letter-spacing:-.03em}
.day.on{background:var(--ink);color:rgba(255,255,255,.6)}.day.on b{color:#fff}
.days .nav2{margin-left:auto;display:flex;gap:6px}.days .nav2 span{width:36px;height:36px;border-radius:99px;box-shadow:inset 0 0 0 1px var(--line2);display:flex;align-items:center;justify-content:center}
.body{display:grid;grid-template-columns:64px repeat(3,1fr);position:relative}
.hrs{padding-top:56px}.hrs div{height:${H}px;font-size:11px;color:var(--mute2);text-align:right;padding-right:12px;transform:translateY(-7px)}
.sc{border-left:1px solid var(--line)}
.sh{display:flex;align-items:center;gap:9px;height:56px;padding:0 14px;border-bottom:1px solid var(--line)}.sh b{display:block;font-size:13.5px;font-weight:500}.sh small{color:var(--mute);font-size:11.5px}
.lane{position:relative;height:${H * 9}px;background:repeating-linear-gradient(var(--line) 0 1px,transparent 1px ${H}px)}
.bk{position:absolute;left:8px;right:8px;padding:9px 11px;border-radius:14px;background:var(--paper);border-left:3px solid var(--ink);font-size:12.5px;overflow:hidden}
.bk .mono{font-size:10.5px;color:var(--mute)}.bk b{display:block;font-weight:500;font-size:13.5px;margin-top:2px}.bk small{color:var(--mute);font-size:12px}
.bk.sig{background:var(--sigtint);border-color:var(--sig)}.bk.dep{background:#FDF1DF;border-color:#F4B455}
.bk.free{background:transparent;border:1.5px dashed var(--line2);color:var(--mute);display:flex;align-items:center;justify-content:center;gap:6px;font-weight:500}
.now{position:absolute;left:64px;right:0;height:2px;background:var(--sig);z-index:2}.now::before{content:"";position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:99px;background:var(--sig)}
.rail2{display:flex;flex-direction:column;gap:16px}
.rail2 .card{padding:22px}
.slots{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:14px}
.slots span{height:40px;border-radius:12px;box-shadow:inset 0 0 0 1px var(--line2);display:flex;align-items:center;justify-content:center;font-size:13px}
.slots span.on{background:var(--ink);color:#fff;box-shadow:none}
.svc{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.svc b{display:block;font-weight:500;font-size:14px}.svc small{color:var(--mute);font-size:12.5px}.svc .p{margin-left:auto;text-align:right;font-weight:500}
.svc .p small{display:block;font-weight:400}
`, app('Bookings', `${top('Bookings', '7 TODAY', `<div class="seg"><span class="on">Day</span><span>Week</span><span>List</span></div>${btn('New booking', 'ink', { icon: 'plus', sm: true })}`)}
<div class="cal"><div class="shellc grid"><div class="card">
 <div class="days">${[['MON', 30], ['TUE', 1], ['WED', 2], ['THU', 3], ['FRI', 4], ['SAT', 5]].map(([d, n]) => `<div class="day${n === 3 ? ' on' : ''}">${d}<b>${n}</b></div>`).join('')}
  <span class="mono" style="margin-left:18px;font-size:12px;color:var(--mute)">DECEMBER 2026</span><div class="nav2"><span>${ic('left', 16)}</span><span style="transform:scaleX(-1)">${ic('left', 16)}</span></div></div>
 <div class="body"><div class="hrs">${HOURS.map((h) => `<div class="mono">${h}</div>`).join('')}</div>
  ${staffCol('Esi Quaye', 4, 'Braids, styling', [blk('10:00', 180, 'Knotless braids', 'Adwoa Mensah · deposit paid', 'sig'), blk('14:00', 90, 'Silk press', 'Akua Mensah'), blk('16:00', 60, 'Free', '', 'free').replace('<span class="mono">16:00</span><b>Free</b><small></small>', `${ic('plus', 14)}16:00 free`)])}
  ${staffCol('Kofi Asare', 1, 'Tailoring', [blk('09:30', 45, 'Dress fitting', 'Esi Quaye'), blk('11:00', 60, 'Measurements', 'Nana Adjei · awaiting deposit', 'dep'), blk('13:30', 45, 'Dress fitting', 'Esi Quaye'), blk('15:00', 90, 'Alterations', 'Kojo Amponsah')])}
  ${staffCol('Ama Serwaa', 0, 'Pick-ups', [blk('12:00', 30, 'Pick-up, order #1039', 'Kofi Asare · in shop'), blk('16:00', 30, 'Pick-up, order #1047', 'Abena Owusu')])}
  <div class="now" style="top:${56 + (1 * 60 + 12) * (H / 60)}px"></div>
 </div></div></div>
 <div class="rail2">
  <section class="card"><div class="h3">Next free times</div><div class="mu" style="font-size:13px;margin-top:4px">Knotless braids · 3 h · Esi</div>
   <div class="slots">${['Fri 09:00', 'Fri 13:00', 'Sat 09:00', 'Sat 12:30', 'Mon 10:00', 'Mon 14:00'].map((s, i) => `<span class="mono${i === 0 ? ' on' : ''}">${s}</span>`).join('')}</div>
   <div style="margin-top:14px">${btn('Send times in chat', 'line', { icon: 'chat', sm: true, full: true })}</div></section>
  <section class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="h3">What you offer</span>${btn('Add', 'line', { icon: 'plus', sm: true })}</div>
   <div style="margin-top:12px">
   ${[['Knotless braids', '180 min · 1 at once', '450', 'GHS 100 deposit'], ['Silk press', '90 min · 2 at once', '220', ''], ['Dress fitting', '45 min · 1 at once', '0', 'Free'], ['Measurements', '60 min · 1 at once', '80', 'GHS 50 deposit']]
     .map(([n, d, p, x]) => `<div class="svc"><div><b>${n}</b><small>${d}</small></div><div class="p num">${p === '0' ? 'Free' : `GHS ${p}`}<small class="mu">${x && p !== '0' ? x : ''}</small></div></div>`).join('')}</div></section>
 </div></div>`)));

/* ---------- Products ---------- */
const PROD = [
  ['Black sneakers', 'Sizes 39–45', '380', 3, 5, '#1E1E20', '#3A3A3D', 'SNK-BLK'],
  ['Leather sandals', 'Sizes 37–41', '190', 14, 4, '#B5793F', '#D9A066', 'SDL-LTH'],
  ['Kente tote', 'One size', '210', 8, 3, '#E2A12B', '#2F6B3F', 'TOT-KNT'],
  ['Ankara dress', 'Sizes 8–14', '320', 0, 3, '#C2410C', '#1F4E8C', 'DRS-ANK', 'made'],
  ['Beaded earrings', 'Gold, coral', '50', 26, 6, '#E8C46A', '#B23A2B', 'EAR-BDS'],
  ['Head wrap', '6 prints', '60', 2, 5, '#7A2E8E', '#E25B3A', 'WRP-PRT'],
  ['Wax print shirt', 'Sizes S–XL', '185', 11, 4, '#2D6A8A', '#E6B53A', 'SHT-WAX'],
  ['Shea body butter', '250 ml', '95', 31, 8, '#EADBC0', '#B59A6A', 'SHE-250'],
];
const pcard = ([n, v, p, stock, warn, c1, c2, sku, made]) => {
  const low = !made && stock <= warn;
  return `<div class="pc"><div class="ph" style="background:linear-gradient(135deg,${c1},${c2})"><span class="pin mono">${sku}</span>${low ? `<span class="lw">${chip(`Low · ${stock} left`, 'c-sig')}</span>` : ''}</div>
 <div class="pb"><div class="pr"><b>${n}</b><span class="num">GHS ${p}</span></div><small>${v}</small>
 <div class="st">${made ? `<span class="mu">${ic('clock', 14)} Made to order · 5 days</span>` : `<div class="mt"><i style="width:${Math.min(100, (stock / 31) * 100)}%;background:${low ? 'var(--sig)' : '#3FA66A'}"></i></div><span class="num">${stock} in stock</span>`}</div></div></div>`;
};

out('products.html', page('Flowdesk · Products', common + `
.tools{display:flex;align-items:center;gap:10px;margin-bottom:16px}.tools .pillin{width:300px}
.alert{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:20px;background:var(--ink);color:#fff;margin-bottom:16px}
.alert .i{width:36px;height:36px;border-radius:11px;background:var(--sig);display:flex;align-items:center;justify-content:center}
.alert b{font-weight:500}.alert small{color:rgba(255,255,255,.6);font-size:13px;display:block}.alert .btn{margin-left:auto}
.pg{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.pc{padding:7px;border-radius:26px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.04),0 20px 40px -30px rgba(12,12,13,.35)}
.ph{position:relative;height:150px;border-radius:20px;overflow:hidden}
.ph::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 20% 10%,rgba(255,255,255,.28),transparent 55%)}
.pin{position:absolute;left:10px;bottom:10px;z-index:1;font-size:10.5px;padding:3px 8px;border-radius:99px;background:rgba(255,255,255,.85);color:var(--ink)}
.lw{position:absolute;right:10px;top:10px;z-index:1}
.pb{padding:14px 12px 10px}.pr{display:flex;justify-content:space-between}.pr b{font-weight:500;font-size:15px}.pr span{font-weight:600}
.pb small{color:var(--mute);font-size:12.5px}
.st{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12.5px;color:var(--mute)}.st .mu svg{vertical-align:-2px}
.mt{flex:1;height:5px;border-radius:9px;background:var(--paper2);overflow:hidden}.mt i{display:block;height:100%;border-radius:9px}
`, app('Products', `${top('Products', '8 ITEMS', `${btn('Import from a spreadsheet', 'line', { icon: '', sm: true })}${btn('Add product', 'ink', { icon: 'plus', sm: true })}`)}
<div class="alert"><span class="i">${ic('box', 18)}</span><div><b>3 products are running low</b><small>Black sneakers, Head wrap and Leather sandals are at or below the level you set.</small></div>${btn('Review stock', 'white', { icon: 'right', sm: true })}</div>
<div class="tools"><div class="seg"><span class="on">All <em>8</em></span><span>In stock now</span><span>Made to order</span><span>Low stock <em class="hot">3</em></span></div><span style="margin-left:auto"></span><div class="pillin">${ic('search', 17)}<span>Search name or SKU</span></div><div class="seg"><span class="on">${ic('grid', 15)}</span><span>${ic('filter', 15)}</span></div></div>
<div class="pg">${PROD.map(pcard).join('')}</div>`)));

/* ---------- Payments ---------- */
const PAY = [
  ['FLW-1047', 'Abena Owusu', 1, 'MTN MoMo', 'MTN', '#FFCC00', '#0C0C0D', '260.00', 'Paid', 'c-done', '10:14'],
  ['FLW-1046', 'Yaw Boateng', 3, 'Payment link', '', '#fff', '#0C0C0D', '185.00', 'Waiting', 'c-sig', '09:58'],
  ['—', 'Akua Mensah', 5, 'MoMo screenshot', 'IMG', '#FDF1DF', '#9A5208', '120.00', 'Needs checking', 'c-pend', '09:40'],
  ['FLW-1045', 'Efua Asante', 4, 'Visa •• 4021', 'VISA', '#0C0C0D', '#fff', '540.00', 'Paid', 'c-done', '09:33'],
  ['FLW-1044', 'Kojo Amponsah', 2, 'Telecel Cash', 'TC', '#E4002B', '#fff', '95.00', 'Paid', 'c-done', '09:13'],
  ['FLW-1042', 'Kwame Mensah', 0, 'MTN MoMo', 'MTN', '#FFCC00', '#0C0C0D', '405.00', 'Paid', 'c-done', '08:24'],
  ['FLW-1031', 'Esi Quaye', 4, 'MTN MoMo', 'MTN', '#FFCC00', '#0C0C0D', '−80.00', 'Refund', 'c-proc', 'Yesterday'],
  ['FLW-1029', 'Akosua Darko', 5, 'Payment link', '', '#fff', '#0C0C0D', '320.00', 'Voided', 'c-canc', 'Mon'],
];
const prow = ([ref, n, tone, m, mk, bg, fg, a, s, sc, t]) => `<tr><td><div class="who">${av(ini(n), 30, tone)}<b>${n}</b></div></td>
<td><div class="mth"><span class="mk" style="background:${bg};color:${fg}">${mk || ic('send', 13)}</span>${m}</div></td><td class="mono mu" style="font-size:12px">${ref}</td>
<td>${chip(s, sc)}</td><td class="r num"><b>GHS ${a}</b></td><td class="r mono t">${t}</td></tr>`;

out('payments.html', page('Flowdesk · Payments', common + `
.kp{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:16px;margin-bottom:16px}
.kp .card{padding:22px 24px}.kp .hd{display:flex;align-items:center;gap:8px;color:var(--mute);font-size:13.5px;font-weight:500;margin-bottom:16px}.kp .hd .chip{margin-left:auto}
.dk{background:var(--ink)!important;color:#fff;position:relative;overflow:hidden}.dk .hd{color:rgba(255,255,255,.6)}
.dk .g{position:absolute;left:-120px;bottom:-300px;width:700px;height:500px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.6),rgba(255,90,31,0) 70%)}
.dk .big sup{color:rgba(255,255,255,.5)}.split{position:relative;display:flex;gap:6px;height:8px;margin-top:20px}.split i{border-radius:9px}
.lg{position:relative;display:flex;gap:16px;margin-top:12px;font-size:12px;color:rgba(255,255,255,.65)}.lg span{display:flex;align-items:center;gap:6px}.lg i{width:8px;height:8px;border-radius:3px}
.chk{display:flex;gap:14px;align-items:center}
.shot{width:70px;height:92px;border-radius:12px;background:linear-gradient(#F7F6F3,#E9E6DF);box-shadow:inset 0 0 0 1px var(--line2);padding:8px;display:flex;flex-direction:column;gap:5px;flex:none}
.shot i{height:5px;border-radius:9px;background:rgba(12,12,13,.12)}.shot i.y{background:#FFCC00;width:50%}
.mth{display:flex;align-items:center;gap:10px}.mk{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:700;box-shadow:inset 0 0 0 1px var(--line)}
.tbl .card{padding:4px 8px}
.th2{display:flex;align-items:center;padding:12px 8px 6px;gap:10px}
`, app('Payments', `${top('Payments', 'PAYSTACK · LIVE', `${btn('Export', 'line', { icon: '', sm: true })}${btn('Payment link', 'ink', { icon: 'plus', sm: true })}`)}
<div class="kp">
 <section class="card dk"><div class="g"></div><div class="hd" style="position:relative">Received this week ${chip('Paid out to GCB ••• 0457', 'c-dark')}</div>
  <div class="big num" style="position:relative"><sup>GHS</sup>12,480<span style="color:rgba(255,255,255,.35)">.00</span></div>
  <div class="split"><i style="flex:68;background:#FFCC00"></i><i style="flex:18;background:#fff"></i><i style="flex:14;background:#E4002B"></i></div>
  <div class="lg"><span><i style="background:#FFCC00"></i>MTN MoMo 68%</span><span><i style="background:#fff"></i>Cards 18%</span><span><i style="background:#E4002B"></i>Telecel Cash 14%</span></div></section>
 <section class="card"><div class="hd">Waiting on customers</div><div class="big num"><sup>GHS</sup>720</div><div class="mu" style="margin-top:12px;font-size:13.5px">4 payment links sent, oldest 2 h ago</div>
  <div style="margin-top:16px">${btn('Nudge all 4', 'line', { icon: 'send', sm: true })}</div></section>
 <section class="card"><div class="hd">Needs checking ${chip('1', 'c-pend')}</div>
  <div class="chk"><div class="shot"><i class="y"></i><i></i><i style="width:70%"></i><i></i><i style="width:40%"></i></div>
   <div><b style="font-weight:500">Akua Mensah sent a screenshot</b><div class="mu" style="font-size:13px;margin:3px 0 12px">Says GHS 120.00 by MoMo for order #1048. No matching Paystack payment yet.</div>
   <div style="display:flex;gap:8px">${btn('Confirm', 'ink', { icon: 'check', sm: true })}${btn('Ask again', 'line', { icon: '', sm: true })}</div></div></div></section>
</div>
<div class="shellc tbl"><div class="card">
 <div class="th2"><div class="seg"><span class="on">All payments</span><span>Needs checking <em class="hot">1</em></span><span>Invoices</span><span>Payment ledger</span></div><span style="margin-left:auto"></span><div class="pillin">${ic('search', 17)}<span>Name, order or reference</span></div></div>
 <table><thead><tr><th>Customer</th><th>Method</th><th>Reference</th><th>Status</th><th class="r">Amount</th><th class="r">Time</th></tr></thead><tbody>${PAY.map(prow).join('')}</tbody></table>
</div></div>`)));
console.log('ok');
