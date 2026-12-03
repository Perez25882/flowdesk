import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLANS, TRIAL_DAYS, type Plan } from '@/config/plans';
import { Avatar, Bars, BtnLink, Chip, EmLogo, Icon, type ChipTone, type IconName } from '@/components/ember/kit';
import '@/styles/ember/landing.css';

/**
 * The public page, built from the approved Ember mock
 * (engineering/design/v2/landing.mjs, imported to Figma as "Landing").
 * The product pictures in the hero and the bento are illustrations with sample
 * names, as in the mock; prices and plan limits come from config/plans.
 */

const SECTIONS = [
  { label: 'Product', href: '#product' },
  { label: 'How it works', href: '#how' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Help', href: 'mailto:hello@flowdesk.gh' },
];

function NavBar(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <nav className="navbar" aria-label="Main">
      <Link to="/" aria-label="Flowdesk home"><EmLogo size={28} text={19} /></Link>
      <div className="links">{SECTIONS.map((s) => <a key={s.href} href={s.href}>{s.label}</a>)}</div>
      <Link to="/login" className="in">Sign in</Link>
      <BtnLink to="/register" kind="sig" sm>Start free trial</BtnLink>
      <button type="button" className="burger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Icon name="menu" size={22} />
      </button>
      {open && (
        <div className="mnav" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="row1">
            <EmLogo size={28} text={19} />
            <button type="button" className="burger" style={{ display: 'flex' }} aria-label="Close menu" onClick={() => setOpen(false)}>
              <Icon name="close" size={22} />
            </button>
          </div>
          {SECTIONS.map((s) => <a key={s.href} className="l" href={s.href} onClick={() => setOpen(false)}>{s.label}</a>)}
          <div className="ctas">
            <BtnLink to="/register" kind="sig" full>Start your {TRIAL_DAYS}-day trial</BtnLink>
            <BtnLink to="/login" kind="ghost" icon={null} full>Sign in</BtnLink>
          </div>
        </div>
      )}
    </nav>
  );
}

type Card = [id: string, name: string, items: string, pay: string, tone: ChipTone, amt: string, where: string, av: number, lift?: boolean];

const BOARD: Array<[title: string, n: number, dot: string, cards: Card[]]> = [
  ['Pending', 6, '#F4B455', [
    ['1046', 'Yaw Boateng', 'Wax print shirt, size L', 'Link sent', 'sig', '185.00', 'Osu', 3],
    ['1048', 'Akua Mensah', 'Head wrap × 2', 'Link sent', 'sig', '120.00', 'Tema', 5],
    ['1049', 'Kojo Asante', 'Shea body butter', 'Unpaid', 'canc', '95.00', 'Madina', 2],
  ]],
  ['Processing', 5, '#0C0C0D', [
    ['1047', 'Abena Owusu', 'Kente tote, Beaded earrings', 'Paid · MoMo', 'done', '260.00', 'Spintex', 1],
    ['1042', 'Kwame Mensah', 'Black sneakers, size 42', 'Paid · MoMo', 'done', '405.00', 'East Legon', 0, true],
  ]],
  ['Fulfilled', 12, '#3FA66A', [
    ['1045', 'Efua Asante', 'Leather sandals × 2', 'Paid · Card', 'done', '540.00', 'Airport', 4],
    ['1044', 'Kojo Amponsah', 'Shea body butter', 'Paid · MoMo', 'done', '95.00', 'Adenta', 2],
  ]],
  ['Cancelled', 1, '#B9B7B1', [
    ['1043', 'Akosua Darko', 'Ankara dress, size 10', 'Unpaid', 'canc', '320.00', 'Kasoa', 5],
  ]],
];

const MOCK_NAV: Array<[IconName, string, boolean?, string?]> = [
  ['grid', 'Overview'], ['receipt', 'Orders', true], ['chat', 'Messages', false, '3'], ['users', 'Customers'],
  ['calendar', 'Bookings'], ['box', 'Products'], ['card', 'Payments'], ['chart', 'Reports'],
];

function ProductPicture(): React.JSX.Element {
  return (
    <div className="stage" aria-hidden="true">
      <div className="shellw"><div className="win">
        <div className="wbar"><i /><i /><i /><span className="mono">Orders · Ama&apos;s Closet</span></div>
        <div className="ms">
          {MOCK_NAV.map(([icon, label, on, n]) => (
            <div key={label} className={on ? 'n on' : 'n'}><Icon name={icon} size={16} />{label}{n && <em>{n}</em>}</div>
          ))}
        </div>
        <div className="mm">
          <div className="mm-h"><h3>Orders</h3><div className="seg"><span className="on">Board</span><span>List</span></div>
            <span style={{ marginLeft: 'auto' }} className="btn btn-ink sm"><span>New order</span><span className="btn-i"><Icon name="plus" size={14} sw={1.75} /></span></span>
          </div>
          <div className="board">
            {BOARD.map(([title, n, dot, cards]) => (
              <div key={title} className="col">
                <div className="col-h"><i style={{ background: dot }} />{title}<span className="mono">{n}</span></div>
                {cards.map(([id, name, items, pay, tone, amt, where, av, lift]) => (
                  <div key={id} className={lift ? 'oc lift' : 'oc'}>
                    <div className="oc-t"><span className="mono">#{id}</span><Chip tone={tone}>{pay}</Chip></div>
                    <div className="oc-n"><Avatar name={name} size={22} tone={av} /><b>{name}</b></div>
                    <small>{items}</small>
                    <div className="oc-b"><b className="num">GHS {amt}</b><span><Icon name="truck" size={13} />{where}</span></div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div></div>

      <div className="phone"><div className="scr">
        <div className="p-h"><Icon name="left" size={18} /><Avatar name="Kwame Mensah" size={32} tone={0} />
          <div><b>Kwame Mensah</b><small><i />WhatsApp · assistant on</small></div></div>
        <div className="msgs">
          <div className="b">Hi, do you still have the black sneakers in 42?<time>09:41</time></div>
          <div className="b me">Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25. Shall I send a payment link?<time>09:41</time></div>
          <div className="b">Yes please<time>09:42</time></div>
          <div className="ordm"><div className="mono" style={{ fontSize: 10.5, color: 'rgba(255,255,255,.55)' }}>ORDER #1042</div>
            <div className="r"><span>Black sneakers · 42</span><span>380.00</span></div>
            <div className="r"><span>Delivery · East Legon</span><span>25.00</span></div>
            <div className="tot"><span>Total</span><span>GHS 405.00</span></div>
            <div className="pay"><Icon name="card" size={14} />Pay with MoMo or card</div></div>
          <div className="sys"><Icon name="check" size={13} sw={2} />Paid · MTN MoMo · 09:44</div>
        </div>
        <div className="comp">Message<span><Icon name="send" size={14} /></span></div>
      </div></div>

      <div className="toast"><div className="t"><i />Needs you<span>2 MIN</span></div>
        <p><b>Efua Asante</b> asked for GHS 300 for two pairs. That is below the floor price you set.</p>
        <div className="a">
          <span className="btn btn-ink sm"><span>Reply</span><span className="btn-i"><Icon name="right" size={14} sw={1.75} /></span></span>
          <span className="btn btn-line sm noi"><span>Hold the price</span></span>
        </div></div>
    </div>
  );
}

function Hero(): React.JSX.Element {
  return (
    <header className="hero">
      <div className="gridbg" /><div className="glow" />
      <NavBar />
      <div className="wrap h-copy">
        <span className="eyebrow" style={{ background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)' }}>
          <b />For shops in Ghana that sell on WhatsApp</span>
        <h1>The order desk for shops<br /><span>that sell in the chat.</span></h1>
        <div className="h-row">
          <p>Every chat becomes an order. Every order gets a Paystack link for <b>Mobile Money or card</b>. The assistant answers while you work, and hands a customer to you when it should.</p>
          <div className="h-cta">
            <div className="two">
              <BtnLink to="#how" kind="ghost" icon={null}>See how it works</BtnLink>
              <BtnLink to="/register" kind="sig">Start your {TRIAL_DAYS}-day trial</BtnLink>
            </div>
            <small>Then from {PLANS.STARTER.price} a month.</small>
          </div>
        </div>
        <ProductPicture />
      </div>
    </header>
  );
}

function Steps(): React.JSX.Element {
  return (
    <div className="steps"><div className="rail" />
      <div className="step on"><span className="no mono">01</span><h3>It answers from your catalogue</h3>
        <p>Price, sizes, stock and delivery fees come from your products and zones, not from guesses.</p>
        <div className="frag core" style={{ background: '#F1EFEA', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="b" style={{ maxWidth: 250 }}>Do you still have the black sneakers in 42?</div>
          <div className="b me" style={{ maxWidth: 280 }}>Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25.</div>
        </div></div>
      <div className="step"><span className="no mono">02</span><h3>It writes the order</h3>
        <p>Items, delivery zone and total land on your board the moment the customer says yes.</p>
        <div className="frag core">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ color: 'var(--mute)', fontSize: 12 }}>ORDER #1042</span><Chip tone="pend" dot>Pending</Chip></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}><span>Black sneakers · 42 × 1</span><b className="num" style={{ fontWeight: 500 }}>GHS 380.00</b></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, color: 'var(--mute)' }}><span>Delivery · East Legon</span><span className="num">GHS 25.00</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTop: '1px dashed var(--line2)', fontWeight: 600, fontSize: 15 }}>
            <span>Total</span><span className="num">GHS 405.00</span></div>
        </div></div>
      <div className="step"><span className="no mono">03</span><h3>It gets you paid</h3>
        <p>A Paystack link goes out in the chat. The order turns paid when Paystack confirms, not before.</p>
        <div className="frag core" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 42, height: 42, borderRadius: 13, background: '#FFCC00', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 11, flex: 'none' }}>MoMo</span>
          <div><b style={{ fontWeight: 500, fontSize: 14 }}>GHS 405.00 received</b><div style={{ color: 'var(--mute)', fontSize: 12 }}>MTN Mobile Money · 09:44</div></div>
          <span style={{ marginLeft: 'auto' }}><Chip tone="done">Paid</Chip></span>
        </div></div>
    </div>
  );
}

const INBOX: Array<[string, string, string, string, ChipTone, number]> = [
  ['Efua Asante', 'Can you do GHS 300 for the two pairs?', '2 MIN', 'Below your floor price', 'sig', 4],
  ['Yaw Boateng', 'Three days and my parcel hasn’t come', '14 MIN', 'Delivery complaint', 'sig', 3],
  ['Nana Adjei', 'Do you sell wholesale to shops in Kumasi?', '31 MIN', 'Not in your answers', 'sig', 2],
  ['Abena Owusu', 'Thank you! Received it this morning', '1 H', 'Handled by assistant', 'proc', 1],
];

function Bento(): React.JSX.Element {
  return (
    <div className="bento">
      <div className="bx dark s7 r2">
        <span className="eyebrow" style={{ background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.12)', marginBottom: 22 }}><b />Needs you</span>
        <h3>The assistant sells. You step in only when it matters.</h3>
        <p>A discount below your floor, a question it has no answer for, a customer who is upset: it stops, hands the chat to you and tells you why.</p>
        <div className="inbox" aria-hidden="true"><div className="core">
          <div className="ib-tabs"><span>All 48</span><span className="on">Needs you<em>3</em></span><span>Assistant 45</span></div>
          {INBOX.map(([n, msg, when, tag, tone, av]) => (
            <div key={n} className="ibr"><Avatar name={n} size={36} tone={av} /><div><b>{n}</b><small>{msg}</small></div>
              <div className="rt"><span className="mono">{when}</span><Chip tone={tone}>{tag}</Chip></div></div>
          ))}
        </div></div>
      </div>
      <div className="bx s5">
        <h3>Mobile Money and cards, through Paystack.</h3>
        <div className="pays" aria-hidden="true">
          <div className="py"><span className="m" style={{ background: '#FFCC00' }}>MTN</span><div><b>Kwame Mensah</b><small>Order #1042 · MoMo</small></div>
            <div className="amt"><b className="num">GHS 405.00</b><Chip tone="done">Paid</Chip></div></div>
          <div className="py"><span className="m" style={{ background: 'var(--ink)', color: '#fff' }}>VISA</span><div><b>Efua Asante</b><small>Order #1045 · Card</small></div>
            <div className="amt"><b className="num">GHS 540.00</b><Chip tone="done">Paid</Chip></div></div>
          <div className="py"><span className="m" style={{ background: '#fff', boxShadow: 'inset 0 0 0 1px var(--line2)' }}><Icon name="send" size={16} /></span>
            <div><b>Yaw Boateng</b><small>Order #1046 · link sent</small></div>
            <div className="amt"><b className="num">GHS 185.00</b><Chip tone="sig">Waiting</Chip></div></div>
        </div>
      </div>
      <div className="bx orange s5">
        <h3>Bookings sit right next to orders.</h3>
        <p>Salons, tailors and studios take appointments in the same chat.</p>
        <div className="bk" aria-hidden="true"><div>
          <div className="mono" style={{ fontSize: 10.5, color: 'var(--mute)' }}>THU 3 DEC · 10:00</div>
          <b style={{ display: 'block', fontWeight: 500, marginTop: 4 }}>Knotless braids</b>
          <small style={{ color: 'var(--mute)' }}>Adwoa Mensah · 3 h · Esi</small></div></div>
      </div>
      <div className="bx s5">
        <h3>Your team signs in with a phone number.</h3>
        <div className="staff" aria-hidden="true">
          <div className="sf"><Avatar name="Ama Serwaa" size={34} tone={0} /><div><b>Ama Serwaa</b><small>ama@amascloset.com</small></div><Chip tone="proc">Owner</Chip></div>
          <div className="sf"><Avatar name="Kofi Asare" size={34} tone={1} /><div><b>Kofi Asare</b><small className="mono">024 418 7702</small></div><Chip tone="done">Staff</Chip></div>
          <div className="sf"><Avatar name="Esi Quaye" size={34} tone={4} /><div><b>Esi Quaye</b><small className="mono">055 230 1194</small></div><Chip tone="done">Staff</Chip></div>
        </div>
      </div>
      <div className="bx s7 rep">
        <div><h3>See what sold, and who keeps coming back.</h3><p>Takings by day, best sellers and repeat customers, ready when you close up.</p></div>
        <div><Bars values={[18, 22, 15, 26, 24, 31, 23, 28, 33, 27, 35, 38]} width={330} height={170} gap={8} r={7} /></div>
      </div>
    </div>
  );
}

const limit = (n: number | null): string => (n === null ? 'Unlimited' : n.toLocaleString('en-GH'));

function PlanCard({ plan, featured = false }: { plan: Plan; featured?: boolean }): React.JSX.Element {
  const rows: Array<[string, string]> = [
    ['Conversations a month', limit(plan.conversationsPerMonth)],
    ['Orders a month', limit(plan.ordersPerMonth)],
    ['Staff seats', limit(plan.staffSeats)],
    plan.features.namedSupport ? ['Named support', 'Yes'] : ['Products', limit(plan.products)],
  ];
  return (
    <div className={featured ? 'pc feat' : 'pc'}><div className="core">
      <h3>{plan.name}{featured && <Chip tone="sig">Most shops pick this</Chip>}</h3>
      <div className="aud">{plan.audience}</div>
      <div className="amt"><sup>GHS</sup><b className="num">{plan.price.replace('GHS ', '')}</b><small>a month</small></div>
      <BtnLink to="/register" kind={featured ? 'sig' : 'line'} icon={featured ? 'upright' : null} full>Start your free trial</BtnLink>
      <ul>{rows.map(([l, v]) => <li key={l}><Icon name="check" size={16} sw={2} />{l}<b className="num">{v}</b></li>)}</ul>
    </div></div>
  );
}

export default function LandingPage(): React.JSX.Element {
  return (
    <div className="em-page em-landing">
      <a href="#content" className="fd-skip-link">Skip to content</a>
      <Hero />
      <main id="content">
        <section className="s" id="how" style={{ paddingTop: 110 }}><div className="wrap">
          <span className="label">How a sale moves</span>
          <div className="split"><h2>From first message<br /><span>to money in.</span></h2>
            <p className="lead">Your customers keep messaging you where they already are. Flowdesk does the counting, the chasing and the receipts.</p></div>
          <Steps />
        </div></section>

        <section className="s" id="product" style={{ paddingTop: 20 }}><div className="wrap">
          <span className="label">Behind the counter</span>
          <div className="split"><h2>One desk for orders,<br /><span>chats, bookings and cash.</span></h2>
            <p className="lead">Built for a shop with one phone and a busy afternoon, and for the day you hire someone to help.</p></div>
          <Bento />
        </div></section>

        <section className="s" id="pricing" style={{ paddingTop: 20 }}><div className="wrap">
          <span className="label">Pricing</span>
          <div className="split"><h2>Fourteen days free.<br /><span>Then one price a month.</span></h2>
            <p className="lead">Every plan has the assistant, payment links and the full inbox. Pick by how many people help you and how busy the chat gets.</p></div>
          <div className="price">
            <PlanCard plan={PLANS.STARTER} />
            <PlanCard plan={PLANS.BUSINESS} featured />
            <PlanCard plan={PLANS.GROWTH} />
          </div>
        </div></section>

        <section><div className="wrap">
          <div className="cta"><div className="glow2" />
            <h2>Your next order is already in the chat. <span>Let Flowdesk take it.</span></h2>
            <div className="row">
              <BtnLink to="/register" kind="sig">Start your {TRIAL_DAYS}-day trial</BtnLink>
              <BtnLink to="/login" kind="ghost" icon={null}>Sign in</BtnLink>
            </div>
          </div>
        </div></section>
      </main>
      <div className="wrap">
        <footer>
          <EmLogo size={24} text={17} />
          <nav className="l" aria-label="Footer">
            <a href="#pricing">Pricing</a><a href="mailto:hello@flowdesk.gh">Help</a>
            <Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link>
          </nav>
          <span>© {new Date().getFullYear()} Flowdesk</span>
        </footer>
        <p className="tm">WhatsApp is a trademark of Meta Platforms, Inc. Flowdesk is not affiliated with Meta.</p>
      </div>
    </div>
  );
}
