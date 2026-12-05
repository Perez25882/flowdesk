import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PLANS, TRIAL_DAYS, WHATSAPP_FEES_NOTE, type Plan } from '@/config/plans';
import { Avatar, Bars, BtnLink, Chip, EmLogo, Icon, type ChipTone, type IconName } from '@/components/ember/kit';
import '@/styles/ember/landing.css';

/**
 * The public page, built from the approved Ember mock
 * (engineering/design/v2/landing.mjs, imported to Figma as "Landing").
 * The product pictures in the hero and the bento are illustrations with sample
 * names, as in the mock; prices and plan limits come from config/plans.
 * The hero copy and the "What runs on its own" section go beyond the mock, so the
 * page presents the whole system and not only the chat. Each automation card
 * describes a workflow that exists in apps/api.
 */

const SECTIONS = [
  { label: 'Who it is for', href: '#who' },
  { label: 'Automations', href: '#auto' },
  { label: 'How it works', href: '#how' },
  { label: 'Product', href: '#product' },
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
          <b />For shops and service businesses in Ghana</span>
        <h1>Your shop runs itself.<br /><span>You run the shop.</span></h1>
        <div className="h-row">
          <p>Flowdesk answers the chat, writes the order, collects <b>Mobile Money or card</b> through Paystack, books the appointment, chases the invoice and sums up your day. It stops and asks you when the decision is yours.</p>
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

/**
 * Three businesses that are not shops, told through what Flowdesk does for
 * them: bookings, drop-offs with codes and ready dates, and answers from the
 * owner's own price list. Names and prices are illustrations.
 */
const EXAMPLES: Array<[icon: IconName, who: string, title: string, story: string, asks: string, reply: string]> = [
  ['calendar', 'Beauty artist', 'Bridal bookings and wig revamps, one desk.',
    'Brides book a time in the chat. Each wig comes in with a code, a price from her own list and a ready date.',
    'Is my wig ready? FD-J0042', 'Yes, your curly wig is ready to collect. Full revamp, GHS 250.'],
  ['sliders', 'Tailor', 'Fittings booked, alterations on time.',
    'Customers book a fitting. Every alteration has a due date on the board, and the customer hears the moment it is ready.',
    'When can I collect my kaba?', 'It is due on Friday. We will message you here as soon as it is ready.'],
  ['phone', 'Phone repairer', 'Every phone on the bench, with its code.',
    'Repairs are quoted from your price list. Late ones show on the morning overview, and your phone calendar reminds you on the day.',
    'How much for an iPhone 11 screen?', 'Screen replacement is GHS 900 and takes 2 days.'],
];

function Examples(): React.JSX.Element {
  return (
    <div className="who">
      {EXAMPLES.map(([icon, who, title, story, asks, reply]) => (
        <div key={who} className="au">
          <div className="au-t"><span className="i"><Icon name={icon} size={18} /></span><span className="mono">{who.toUpperCase()}</span></div>
          <h3>{title}</h3>
          <p>{story}</p>
          <div className="chatlet" aria-label={`Example chat: the customer asks "${asks}" and Flowdesk replies "${reply}"`}>
            <span className="q">{asks}</span>
            <span className="a">{reply}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const AUTOMATIONS: Array<[icon: IconName, when: string, title: string, then: string, guard: string]> = [
  ['chat', 'A customer messages', 'Answered from your catalogue', 'Prices, sizes, stock and delivery fees come from your products and zones.', 'Asks you about a price below your floor, or a question it cannot answer'],
  ['receipt', 'They say yes', 'The order is written', 'Items, delivery zone and total land on your board, once, even across several messages.', 'Asks the customer, at most twice, when something is missing'],
  ['card', 'An order is confirmed', 'A Paystack link goes out', 'Mobile Money or card. The order turns paid only after Paystack confirms the amount.', 'Holds a payment that is too little, too much or late for you'],
  ['eye', 'A MoMo screenshot arrives', 'Held for your check', 'Saved against the order and never counted as money until you confirm it.', 'Only you can confirm a screenshot'],
  ['truck', 'An order is paid', 'Prepared, sent, delivered', 'The customer is told at each step, and you are told when stock runs low.', 'Goes quiet the moment you reply in the chat yourself'],
  ['calendar', 'Someone books', 'Only free times are offered', 'A deposit can hold the slot, and the customer is reminded before the visit.', 'Asks you about a payment that arrives after the hold closed'],
  ['send', 'An invoice is due', 'A polite reminder', 'On your schedule, from 1 to 30 days apart, until it is paid.', 'Stops when the invoice is paid or the customer types STOP'],
  ['chart', 'Every morning', 'Yesterday, in a few lines', 'What sold, what is owed and what needs you. Every figure is checked before you see it.', 'Names anything owed or waiting for you to act on'],
];

function Automations(): React.JSX.Element {
  return (
    <div className="auto">
      {AUTOMATIONS.map(([icon, when, title, then, guard]) => (
        <div key={title} className="au">
          <div className="au-t"><span className="i"><Icon name={icon} size={18} /></span><span className="mono">{when}</span></div>
          <h3>{title}</h3>
          <p>{then}</p>
          <div className="au-s"><i />{guard}</div>
        </div>
      ))}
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

        <section className="s" id="who" style={{ paddingTop: 20 }}><div className="wrap">
          <span className="label">Who it is for</span>
          <div className="split"><h2>A shop, a chair<br /><span>or a workbench.</span></h2>
            <p className="lead">Sell from stock, take bookings, or hold what customers leave with you. Pick the parts you need and Flowdesk shows only those.</p></div>
          <Examples />
        </div></section>

        <section className="s" id="auto" style={{ paddingTop: 20 }}><div className="wrap">
          <span className="label">What runs on its own</span>
          <div className="split"><h2>Set it up once.<br /><span>It keeps working.</span></h2>
            <p className="lead">Each of these runs in the background, day and night, and each one knows when to stop and hand the decision to you.</p></div>
          <Automations />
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
            <p className="lead">Every plan has every automation, payment links and the full inbox. Pick by how many people help you and how busy the chat gets.</p></div>
          <div className="price">
            <PlanCard plan={PLANS.STARTER} />
            <PlanCard plan={PLANS.BUSINESS} featured />
            <PlanCard plan={PLANS.GROWTH} />
          </div>
          <p className="fees">{WHATSAPP_FEES_NOTE}</p>
        </div></section>

        <section><div className="wrap">
          <div className="cta"><div className="glow2" />
            <h2>Hand Flowdesk the busywork. <span>Keep the decisions.</span></h2>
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
