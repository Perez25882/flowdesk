// Landing page mock. Run: node landing.mjs
import { writeFileSync } from 'node:fs';
import { ic, logo, btn, status, chip, av, bars, page } from './kit.mjs';

const ocard = (id, name, items, pay, pc, amt, where, tone, lift = false) => `<div class="oc${lift ? ' lift' : ''}">
<div class="oc-t"><span class="mono">#${id}</span>${chip(pay, pc)}</div>
<div class="oc-n">${av(name.split(' ').map((w) => w[0]).join(''), 22, tone)}<b>${name}</b></div>
<small>${items}</small>
<div class="oc-b"><b class="num">GHS ${amt}</b><span>${ic('truck', 13)}${where}</span></div></div>`;

const col = (title, n, dot, cards) =>
  `<div class="col"><div class="col-h"><i style="background:${dot}"></i>${title}<span class="mono">${n}</span></div>${cards.join('')}</div>`;

const css = `
.wrap{width:1240px;margin:0 auto;position:relative}
.hero{position:relative;overflow:hidden;color:#fff;padding:24px 0 0;background:linear-gradient(var(--ink) 0,var(--ink) calc(100% - 230px),var(--paper) calc(100% - 230px))}
.glow{position:absolute;left:50%;top:260px;width:2000px;height:1000px;margin-left:-1000px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.75) 0%,rgba(255,90,31,.28) 36%,rgba(255,90,31,0) 70%)}
.gridbg{position:absolute;left:0;right:0;top:0;height:900px;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:62px 62px;-webkit-mask-image:linear-gradient(#000,transparent)}
.navbar{position:relative;display:flex;align-items:center;width:1080px;margin:0 auto;height:60px;padding:0 8px 0 22px;border-radius:999px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.navbar .links{display:flex;gap:34px;margin:0 auto;font-size:14.5px;color:rgba(255,255,255,.72)}
.navbar .in{font-size:14.5px;color:#fff;margin-right:18px}
.h-copy{position:relative;padding-top:92px}
h1{font-size:86px;font-weight:500;letter-spacing:-.058em;line-height:.95;margin-top:26px}
h1 span{color:rgba(255,255,255,.42)}
.h-row{display:flex;align-items:flex-end;justify-content:space-between;margin-top:36px}
.h-row p{font-size:18px;line-height:1.5;color:rgba(255,255,255,.66);max-width:560px}
.h-row p b{color:#fff;font-weight:500}
.h-cta{display:flex;flex-direction:column;align-items:flex-end;gap:14px}
.h-cta .two{display:flex;gap:10px}
.h-cta small{font-size:13px;color:rgba(255,255,255,.5)}
.stage{position:relative;height:740px;margin-top:72px}
.shellw{position:absolute;left:0;top:0;width:1240px;padding:8px;border-radius:32px;background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 60px 120px -40px rgba(12,12,13,.55)}
.win{height:700px;border-radius:25px;background:var(--paper);color:var(--ink);overflow:hidden;display:grid;grid-template-columns:200px 1fr;grid-template-rows:44px 1fr}
.wbar{grid-column:1/-1;display:flex;align-items:center;gap:7px;padding:0 18px;border-bottom:1px solid var(--line);background:#fff}
.wbar i{width:10px;height:10px;border-radius:99px;background:#E2E0DB}
.wbar span{margin-left:14px;font-size:11.5px;color:var(--mute)}
.ms{padding:16px 12px;border-right:1px solid var(--line);background:#FAF9F7;display:flex;flex-direction:column;gap:3px}
.ms .n{display:flex;align-items:center;gap:10px;height:34px;padding:0 10px;border-radius:10px;font-size:13px;font-weight:500;color:#55544F}
.ms .n.on{background:var(--ink);color:#fff}
.ms .n em{margin-left:auto;font-style:normal;font-size:11px;min-width:20px;height:18px;border-radius:99px;background:var(--sig);color:#fff;display:flex;align-items:center;justify-content:center}
.mm{padding:20px 22px;overflow:hidden}
.mm-h{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.mm-h h3{font-size:22px;font-weight:500;letter-spacing:-.04em}
.seg{display:flex;padding:3px;border-radius:99px;background:rgba(12,12,13,.06);margin-left:8px}
.seg span{height:26px;padding:0 12px;border-radius:99px;font-size:12px;font-weight:500;color:var(--mute);display:flex;align-items:center}
.seg span.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(12,12,13,.12)}
.board{display:grid;grid-template-columns:repeat(4,232px);gap:14px}
.col{padding:10px;border-radius:18px;background:rgba(12,12,13,.035);display:flex;flex-direction:column;gap:8px}
.col-h{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;padding:4px 4px 6px}
.col-h i{width:8px;height:8px;border-radius:3px}.col-h span{margin-left:auto;color:var(--mute);font-weight:400;font-size:11.5px}
.oc{padding:12px;border-radius:14px;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.05),0 6px 14px -10px rgba(12,12,13,.2)}
.oc-t{display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--mute)}
.oc-t .chip{height:20px;font-size:10.5px;padding:0 7px}
.oc-n{display:flex;align-items:center;gap:8px;margin-top:9px}.oc-n b{font-size:13.5px;font-weight:500}
.oc small{display:block;font-size:12px;color:var(--mute);margin-top:4px}
.oc-b{display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:9px;border-top:1px dashed var(--line2)}
.oc-b b{font-size:13px;font-weight:600}.oc-b span{display:flex;align-items:center;gap:5px;font-size:11.5px;color:var(--mute)}
.oc.lift{box-shadow:0 0 0 1.5px var(--sig),0 16px 30px -14px rgba(255,90,31,.55)}
.phone{position:absolute;right:52px;top:96px;width:310px;height:620px;padding:9px;border-radius:50px;background:#1B1B1D;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14),0 60px 100px -30px rgba(0,0,0,.7)}
.scr{height:100%;border-radius:42px;overflow:hidden;background:#F1EFEA;color:var(--ink);display:flex;flex-direction:column}
.p-h{display:flex;align-items:center;gap:9px;padding:42px 14px 12px;background:#fff;border-bottom:1px solid var(--line)}
.p-h b{display:block;font-size:13.5px;font-weight:600}.p-h small{display:flex;align-items:center;gap:5px;font-size:11px;color:#16703A}
.p-h small i{width:6px;height:6px;border-radius:9px;background:#3FA66A}
.msgs{flex:1;padding:14px 12px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;line-height:1.4}
.b{max-width:220px;padding:8px 11px;border-radius:16px 16px 16px 5px;background:#fff;box-shadow:0 1px 1px rgba(12,12,13,.06)}
.b.me{align-self:flex-end;background:var(--ink);color:#fff;border-radius:16px 16px 5px 16px}
.b time{display:block;font-family:"Geist Mono";font-size:9.5px;opacity:.5;margin-top:3px;text-align:right}
.ordm{align-self:flex-end;width:226px;padding:12px;border-radius:16px 16px 5px 16px;background:var(--ink);color:#fff}
.ordm .r{display:flex;justify-content:space-between;font-size:11.5px;color:rgba(255,255,255,.7);margin-top:6px}
.ordm .tot{display:flex;justify-content:space-between;margin-top:9px;padding-top:9px;border-top:1px solid rgba(255,255,255,.14);font-weight:600;font-size:13px}
.ordm .pay{margin-top:10px;height:34px;border-radius:99px;background:var(--sig);display:flex;align-items:center;justify-content:center;gap:6px;font-weight:500;font-size:12.5px}
.sys{align-self:center;display:flex;align-items:center;gap:6px;height:26px;padding:0 11px;border-radius:99px;background:#E5F3EA;color:#16703A;font-size:11.5px;font-weight:500}
.comp{margin:0 10px 14px;height:40px;border-radius:99px;background:#fff;display:flex;align-items:center;padding:0 5px 0 14px;font-size:12.5px;color:var(--mute2)}
.comp span{margin-left:auto;width:30px;height:30px;border-radius:99px;background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center}
.toast{position:absolute;left:-44px;top:470px;width:340px;padding:14px;border-radius:20px;background:#fff;color:var(--ink);box-shadow:0 40px 70px -24px rgba(12,12,13,.45),0 0 0 1px var(--line)}
.toast .t{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:var(--sigdeep)}
.toast .t i{width:8px;height:8px;border-radius:9px;background:var(--sig);box-shadow:0 0 0 4px rgba(255,90,31,.18)}
.toast .t span{margin-left:auto;font-family:"Geist Mono";font-weight:400;color:var(--mute2);font-size:11px}
.toast p{font-size:13.5px;margin:9px 0 12px;line-height:1.45}.toast p b{font-weight:600}
.toast .a{display:flex;gap:8px}
section.s{padding:140px 0}
h2{font-size:60px;font-weight:500;letter-spacing:-.055em;line-height:1}
h2 span{color:var(--mute2)}
.lead{font-size:18px;line-height:1.5;color:var(--mute);max-width:440px}
.split{display:flex;justify-content:space-between;align-items:flex-end;margin:22px 0 64px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;position:relative}
.rail{position:absolute;left:0;right:0;top:20px;height:1px;background:repeating-linear-gradient(90deg,var(--line2) 0 5px,transparent 5px 10px)}
.step .no{position:relative;display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:99px;background:var(--paper);box-shadow:inset 0 0 0 1px var(--line2);font-size:12px}
.step.on .no{background:var(--sig);color:#fff;box-shadow:0 0 0 6px rgba(255,90,31,.15)}
.step h4{font-size:22px;font-weight:500;letter-spacing:-.035em;margin:22px 0 8px}
.step p{color:var(--mute);font-size:15px;max-width:330px;margin-bottom:26px}
.frag{padding:16px;border-radius:20px;font-size:13px}
.bento{display:grid;grid-template-columns:repeat(12,1fr);gap:16px}
.bx{border-radius:30px;padding:34px;position:relative;overflow:hidden;background:#fff;box-shadow:0 1px 2px rgba(12,12,13,.04),0 30px 60px -40px rgba(12,12,13,.3)}
.bx h3{font-size:28px;font-weight:500;letter-spacing:-.045em;line-height:1.08;max-width:420px}
.bx p{color:var(--mute);font-size:15px;margin-top:10px;max-width:420px}
.bx.dark{background:var(--ink);color:#fff}.bx.dark p{color:rgba(255,255,255,.6)}
.inbox{margin-top:30px;padding:7px;border-radius:24px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.inbox .core{border-radius:18px;color:var(--ink);padding:6px 6px 4px}
.ib-tabs{display:flex;gap:18px;padding:10px 12px 0;border-bottom:1px solid var(--line);font-size:13px;font-weight:500;color:var(--mute)}
.ib-tabs span{padding-bottom:10px}.ib-tabs span.on{color:var(--ink);box-shadow:inset 0 -2px 0 var(--sig)}
.ib-tabs em{font-style:normal;margin-left:6px;font-size:11px;padding:1px 6px;border-radius:99px;background:var(--sig);color:#fff}
.ibr{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;padding:12px;border-bottom:1px solid var(--line)}
.ibr:last-child{border:0;opacity:.45}
.ibr b{font-size:14px;font-weight:500}.ibr small{display:block;color:var(--mute);font-size:12.5px;margin-top:1px}
.ibr .rt{display:flex;flex-direction:column;align-items:flex-end;gap:6px;font-size:11px;color:var(--mute2)}
.pays{margin-top:28px;display:flex;flex-direction:column;gap:8px}
.py{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:var(--paper)}
.py .m{width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:700;letter-spacing:-.02em}
.py b{font-size:14px;font-weight:500;display:block}.py small{font-size:12px;color:var(--mute)}
.py .amt{margin-left:auto;display:flex;align-items:center;gap:10px}.py .amt b{font-weight:600}
.staff{margin-top:26px;display:flex;flex-direction:column;gap:8px}
.sf{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:14px;background:var(--paper);font-size:13.5px}
.sf b{font-weight:500;display:block}.sf small{color:var(--mute);font-size:12px}.sf .chip{margin-left:auto}
.price{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;align-items:center}
.pc{padding:8px;border-radius:32px;background:rgba(12,12,13,.035);box-shadow:inset 0 0 0 1px rgba(12,12,13,.05)}
.pc .core{padding:30px;border-radius:25px}
.pc.feat{background:rgba(255,90,31,.12);box-shadow:inset 0 0 0 1px rgba(255,90,31,.25)}
.pc.feat .core{background:var(--ink);color:#fff;padding:40px 30px}
.pc h5{font-size:20px;font-weight:600;letter-spacing:-.03em;display:flex;align-items:center;gap:10px}
.pc .aud{color:var(--mute);font-size:14.5px;margin-top:6px}.pc.feat .aud{color:rgba(255,255,255,.6)}
.pc .amt{display:flex;align-items:baseline;gap:8px;margin:30px 0 26px}
.pc .amt b{font-size:58px;font-weight:300;letter-spacing:-.06em;line-height:1}
.pc .amt sup{font-size:15px;font-weight:500;color:var(--mute);align-self:flex-start;margin-top:6px}
.pc .amt small{color:var(--mute);font-size:14px}.pc.feat .amt sup,.pc.feat .amt small{color:rgba(255,255,255,.55)}
.pc ul{list-style:none;margin-top:28px;display:flex;flex-direction:column;gap:12px;font-size:14.5px}
.pc li{display:flex;align-items:center;gap:10px}.pc li svg{color:var(--sig)}
.pc li b{font-weight:500;margin-left:auto}
.cta{border-radius:40px;background:var(--ink);color:#fff;padding:100px 80px;position:relative;overflow:hidden}
.cta .glow2{position:absolute;right:-300px;bottom:-460px;width:1100px;height:800px;background:radial-gradient(50% 50% at 50% 50%,rgba(255,90,31,.8),rgba(255,90,31,.25) 40%,rgba(255,90,31,0) 70%)}
.cta h2{font-size:72px;max-width:780px;position:relative}.cta h2 span{color:rgba(255,255,255,.45)}
.cta .row{display:flex;align-items:center;gap:12px;margin-top:44px;position:relative}
footer{display:flex;align-items:center;justify-content:space-between;padding:44px 0 56px;color:var(--mute);font-size:13.5px}
footer .l{display:flex;gap:28px}
`;

const steps = `
<div class="steps"><div class="rail"></div>
 <div class="step on"><span class="no mono">01</span><h4>It answers from your catalogue</h4><p>Price, sizes, stock and delivery fees come from your products and zones, not from guesses.</p>
  <div class="frag core" style="background:#F1EFEA;display:flex;flex-direction:column;gap:8px">
   <div class="b" style="max-width:250px">Do you still have the black sneakers in 42?</div>
   <div class="b me" style="max-width:280px">Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25.</div></div></div>
 <div class="step" style="margin-top:40px"><span class="no mono">02</span><h4>It writes the order</h4><p>Items, delivery zone and total land on your board the moment the customer says yes.</p>
  <div class="frag core">
   <div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="color:var(--mute);font-size:12px">ORDER #1042</span>${status('pending')}</div>
   <div style="display:flex;justify-content:space-between;margin-top:14px"><span>Black sneakers · 42 × 1</span><b class="num" style="font-weight:500">GHS 380.00</b></div>
   <div style="display:flex;justify-content:space-between;margin-top:8px;color:var(--mute)"><span>Delivery · East Legon</span><span class="num">GHS 25.00</span></div>
   <div style="display:flex;justify-content:space-between;margin-top:12px;padding-top:12px;border-top:1px dashed var(--line2);font-weight:600;font-size:15px"><span>Total</span><span class="num">GHS 405.00</span></div></div></div>
 <div class="step" style="margin-top:80px"><span class="no mono">03</span><h4>It gets you paid</h4><p>A Paystack link goes out in the chat. The order turns paid when Paystack confirms, not before.</p>
  <div class="frag core" style="display:flex;align-items:center;gap:12px">
   <span style="width:42px;height:42px;border-radius:13px;background:#FFCC00;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px">MoMo</span>
   <div><b style="font-weight:500;font-size:14px">GHS 405.00 received</b><div style="color:var(--mute);font-size:12px">MTN Mobile Money · 09:44</div></div>
   <span style="margin-left:auto">${chip('Paid', 'c-done')}</span></div></div>
</div>`;

const ibr = (i, t, n, msg, when, tag, cls) =>
  `<div class="ibr">${av(i, 36, t)}<div><b>${n}</b><small>${msg}</small></div><div class="rt"><span class="mono">${when}</span>${chip(tag, cls)}</div></div>`;
const py = (mk, mstyle, n, sub, amt, tag, cls) =>
  `<div class="py"><span class="m" style="${mstyle}">${mk}</span><div><b>${n}</b><small>${sub}</small></div><div class="amt"><b class="num">GHS ${amt}</b>${chip(tag, cls)}</div></div>`;
const sf = (i, t, n, sub, role, cls) => `<div class="sf">${av(i, 34, t)}<div><b>${n}</b><small>${sub}</small></div>${chip(role, cls)}</div>`;

const bento = `
<div class="bento">
 <div class="bx dark" style="grid-column:span 7;grid-row:span 2">
  <span class="eyebrow" style="background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);margin-bottom:22px"><b></b>Needs you</span>
  <h3>The assistant sells. You step in only when it matters.</h3>
  <p>A discount below your floor, a question it has no answer for, a customer who is upset: it stops, hands the chat to you and tells you why.</p>
  <div class="inbox"><div class="core">
   <div class="ib-tabs"><span>All 48</span><span class="on">Needs you<em>3</em></span><span>Assistant 45</span></div>
   ${ibr('EA', 4, 'Efua Asante', 'Can you do GHS 300 for the two pairs?', '2 MIN', 'Below your floor price', 'c-sig')}
   ${ibr('YB', 3, 'Yaw Boateng', 'Three days and my parcel hasn’t come', '14 MIN', 'Delivery complaint', 'c-sig')}
   ${ibr('NA', 2, 'Nana Adjei', 'Do you sell wholesale to shops in Kumasi?', '31 MIN', 'Not in your answers', 'c-sig')}
   ${ibr('AO', 1, 'Abena Owusu', 'Thank you! Received it this morning', '1 H', 'Handled by assistant', 'c-proc')}
  </div></div>
 </div>
 <div class="bx" style="grid-column:span 5">
  <h3>Mobile Money and cards, through Paystack.</h3>
  <div class="pays">
   ${py('MTN', 'background:#FFCC00', 'Kwame Mensah', 'Order #1042 · MoMo', '405.00', 'Paid', 'c-done')}
   ${py('VISA', 'background:var(--ink);color:#fff', 'Efua Asante', 'Order #1045 · Card', '540.00', 'Paid', 'c-done')}
   ${py(ic('send', 16), 'background:#fff;box-shadow:inset 0 0 0 1px var(--line2)', 'Yaw Boateng', 'Order #1046 · link sent', '185.00', 'Waiting', 'c-sig')}
  </div>
 </div>
 <div class="bx" style="grid-column:span 5;background:var(--sig);color:#fff;min-height:300px">
  <h3 style="max-width:260px">Bookings sit right next to orders.</h3>
  <p style="color:rgba(255,255,255,.85);max-width:230px">Salons, tailors and studios take appointments in the same chat.</p>
  <div style="position:absolute;right:28px;bottom:28px;width:210px;padding:7px;border-radius:20px;background:rgba(255,255,255,.18)">
   <div style="background:#fff;color:var(--ink);border-radius:14px;padding:12px 14px">
    <div class="mono" style="font-size:10.5px;color:var(--mute)">THU 3 DEC · 10:00</div>
    <b style="display:block;font-weight:500;margin-top:4px">Knotless braids</b>
    <small style="color:var(--mute)">Adwoa Mensah · 3 h · Esi</small></div></div>
 </div>
 <div class="bx" style="grid-column:span 5">
  <h3>Your team signs in with a phone number.</h3>
  <div class="staff">
   ${sf('AS', 0, 'Ama Serwaa', 'ama@amascloset.com', 'Owner', 'c-proc')}
   ${sf('KA', 1, 'Kofi Asare', '<span class="mono">024 418 7702</span>', 'Staff', 'c-done')}
   ${sf('EQ', 4, 'Esi Quaye', '<span class="mono">055 230 1194</span>', 'Staff', 'c-done')}
  </div>
 </div>
 <div class="bx" style="grid-column:span 7;display:grid;grid-template-columns:1fr 330px;gap:30px;align-items:end">
  <div><h3>See what sold, and who keeps coming back.</h3><p>Takings by day, best sellers and repeat customers, ready when you close up.</p></div>
  <div>${bars([18, 22, 15, 26, 24, 31, 23, 28, 33, 27, 35, 38], 330, 170, { gap: 8, r: 7 })}</div>
 </div>
</div>`;

const plan = (name, aud, amt, lines, feat = false) => `<div class="pc${feat ? ' feat' : ''}"><div class="core">
 <h5>${name}${feat ? chip('Most shops pick this', 'c-sig') : ''}</h5><div class="aud">${aud}</div>
 <div class="amt"><sup>GHS</sup><b class="num">${amt}</b><small>a month</small></div>
 ${btn('Start your free trial', feat ? 'sig' : 'line', { full: true, icon: feat ? 'upright' : '' })}
 <ul>${lines.map(([l, v]) => `<li>${ic('check', 16, 2)}${l}<b class="num">${v}</b></li>`).join('')}</ul></div></div>`;

const navItems = [['grid', 'Overview'], ['receipt', 'Orders', 1], ['chat', 'Messages', 0, '3'], ['users', 'Customers'], ['calendar', 'Bookings'], ['box', 'Products'], ['card', 'Payments'], ['chart', 'Reports']];

const body = `
<header class="hero"><div class="gridbg"></div><div class="glow"></div>
 <nav class="navbar">${logo(28, 19)}<div class="links"><span>Product</span><span>How it works</span><span>Pricing</span><span>Help</span></div><span class="in">Sign in</span>${btn('Start free trial', 'sig', { sm: true })}</nav>
 <div class="wrap h-copy">
  <span class="eyebrow" style="background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)"><b></b>For shops in Ghana that sell on WhatsApp</span>
  <h1>The order desk for shops<br><span>that sell in the chat.</span></h1>
  <div class="h-row"><p>Every chat becomes an order. Every order gets a Paystack link for <b>Mobile Money or card</b>. The assistant answers while you work, and hands a customer to you when it should.</p>
   <div class="h-cta"><div class="two">${btn('See how it works', 'ghost', { icon: '' })}${btn('Start your 14-day trial', 'sig')}</div><small>Then from GHS 150 a month.</small></div></div>
  <div class="stage">
   <div class="shellw"><div class="win">
    <div class="wbar"><i></i><i></i><i></i><span class="mono">Orders · Ama's Closet</span></div>
    <div class="ms">${navItems.map(([i, l, on, n]) => `<div class="n${on ? ' on' : ''}">${ic(i, 16)}${l}${n ? `<em>${n}</em>` : ''}</div>`).join('')}</div>
    <div class="mm"><div class="mm-h"><h3>Orders</h3><div class="seg"><span class="on">Board</span><span>List</span></div><span style="margin-left:auto">${btn('New order', 'ink', { sm: true, icon: 'plus' })}</span></div>
     <div class="board">
      ${col('Pending', 6, '#F4B455', [ocard('1046', 'Yaw Boateng', 'Wax print shirt, size L', 'Link sent', 'c-sig', '185.00', 'Osu', 3), ocard('1048', 'Akua Mensah', 'Head wrap × 2', 'Link sent', 'c-sig', '120.00', 'Tema', 5), ocard('1049', 'Kojo Asante', 'Shea body butter', 'Unpaid', 'c-canc', '95.00', 'Madina', 2)])}
      ${col('Processing', 5, '#0C0C0D', [ocard('1047', 'Abena Owusu', 'Kente tote, Beaded earrings', 'Paid · MoMo', 'c-done', '260.00', 'Spintex', 1), ocard('1042', 'Kwame Mensah', 'Black sneakers, size 42', 'Paid · MoMo', 'c-done', '405.00', 'East Legon', 0, true)])}
      ${col('Fulfilled', 12, '#3FA66A', [ocard('1045', 'Efua Asante', 'Leather sandals × 2', 'Paid · Card', 'c-done', '540.00', 'Airport', 4), ocard('1044', 'Kojo Amponsah', 'Shea body butter', 'Paid · MoMo', 'c-done', '95.00', 'Adenta', 2)])}
      ${col('Cancelled', 1, '#B9B7B1', [ocard('1043', 'Akosua Darko', 'Ankara dress, size 10', 'Unpaid', 'c-canc', '320.00', 'Kasoa', 5)])}
     </div></div>
   </div></div>
   <div class="phone"><div class="scr">
    <div class="p-h">${ic('left', 18)}${av('KM', 32, 0)}<div><b>Kwame Mensah</b><small><i></i>WhatsApp · assistant on</small></div></div>
    <div class="msgs">
     <div class="b">Hi, do you still have the black sneakers in 42?<time>09:41</time></div>
     <div class="b me">Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25. Shall I send a payment link?<time>09:41</time></div>
     <div class="b">Yes please<time>09:42</time></div>
     <div class="ordm"><div class="mono" style="font-size:10.5px;color:rgba(255,255,255,.55)">ORDER #1042</div>
      <div class="r"><span>Black sneakers · 42</span><span>380.00</span></div><div class="r"><span>Delivery · East Legon</span><span>25.00</span></div>
      <div class="tot"><span>Total</span><span>GHS 405.00</span></div><div class="pay">${ic('card', 14)}Pay with MoMo or card</div></div>
     <div class="sys">${ic('check', 13, 2)}Paid · MTN MoMo · 09:44</div>
    </div>
    <div class="comp">Message<span>${ic('send', 14)}</span></div>
   </div></div>
   <div class="toast"><div class="t"><i></i>Needs you<span>2 MIN</span></div>
    <p><b>Efua Asante</b> asked for GHS 300 for two pairs. That is below the floor price you set.</p>
    <div class="a">${btn('Reply', 'ink', { sm: true, icon: 'right' })}${btn('Hold the price', 'line', { sm: true, icon: '' })}</div></div>
  </div>
 </div>
</header>

<section class="s" style="padding-top:110px"><div class="wrap">
 <span class="label">How a sale moves</span>
 <div class="split"><h2>From first message<br><span>to money in.</span></h2><p class="lead">Your customers keep messaging you where they already are. Flowdesk does the counting, the chasing and the receipts.</p></div>
 ${steps}
</div></section>

<section class="s" style="padding-top:20px"><div class="wrap">
 <span class="label">Behind the counter</span>
 <div class="split"><h2>One desk for orders,<br><span>chats, bookings and cash.</span></h2><p class="lead">Built for a shop with one phone and a busy afternoon, and for the day you hire someone to help.</p></div>
 ${bento}
</div></section>

<section class="s" style="padding-top:20px"><div class="wrap">
 <span class="label">Pricing</span>
 <div class="split"><h2>Fourteen days free.<br><span>Then one price a month.</span></h2><p class="lead">Every plan has the assistant, payment links and the full inbox. Pick by how many people help you and how busy the chat gets.</p></div>
 <div class="price">
  ${plan('Starter', 'A single shop, run by you.', '150', [['Conversations a month', '500'], ['Orders a month', '300'], ['Staff seats', '1'], ['Products', '50']])}
  ${plan('Business', 'A shop with staff on the floor.', '350', [['Conversations a month', '2,000'], ['Orders a month', 'Unlimited'], ['Staff seats', '5'], ['Products', 'Unlimited']], true)}
  ${plan('Growth', 'Several locations, one ledger.', '700', [['Conversations a month', '10,000'], ['Orders a month', 'Unlimited'], ['Staff seats', '20'], ['Named support', 'Yes']])}
 </div>
</div></section>

<section><div class="wrap">
 <div class="cta"><div class="glow2"></div>
  <h2>Your next order is already in the chat. <span>Let Flowdesk take it.</span></h2>
  <div class="row">${btn('Start your 14-day trial', 'sig')}${btn('Sign in', 'ghost', { icon: '' })}</div>
 </div>
 <footer>${logo(24, 17)}<div class="l"><span>Pricing</span><span>Help</span><span>Privacy</span><span>Terms</span></div><span>© 2026 Flowdesk</span></footer>
</div></section>`;

writeFileSync(new URL('landing.html', import.meta.url), page('Flowdesk · The order desk for shops that sell on WhatsApp', css, body));
console.log('ok');
