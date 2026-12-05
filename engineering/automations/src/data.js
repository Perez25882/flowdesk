/* One entry per automation, read from apps/api/src. Rendered by render.html. */
const FLOWS = [];

FLOWS.push({
  id: 'chat', title: 'A customer message, answered',
  sub: 'Every WhatsApp message goes through the same pipe: stored, understood, then answered by the assistant or handed to you. Nothing is sent without a last check.',
  src: 'webhook.service · message-processor.worker · intent-classifier.worker · services/assistant · outbound.worker',
  status: { v: 'works', note: 'Unit tests pass for the router, decision, pending order and prompts. Database tests: assistant policy 32/32, message pipeline 7/7, inbox ownership 10/10, delivery authorisation 13/13.' },
  flow: [
    { kind: 'trig', tag: 'WEBHOOK', t: 'Meta sends a WhatsApp message to Flowdesk', p: 'Signature checked first. Unsigned or forged calls are dropped.', f: 'modules/webhook/webhook.service.ts' },
    { t: 'Find the shop, save the message, link the customer', p: 'The shop is found from the phone number it was sent to. The customer is matched by phone (Ghana format), or created.', f: 'workers/message-processor.worker.ts' },
    { q: 'What kind of message?', arms: [
      { label: 'Photo', steps: [
        { t: 'Customer has an unpaid order?', p: 'Then the photo is saved as a payment screenshot to check.' },
        { kind: 'end', tone: 'sig', t: 'Owner verifies the payment' } ] },
      { label: 'Owner replied from the WhatsApp app', steps: [
        { kind: 'guard', t: 'Owner took over', p: 'The assistant goes quiet in that chat.' },
        { kind: 'end', tone: 'stop', t: 'No automatic reply' } ] },
      { label: 'Text', steps: [ { t: 'Queued for understanding', p: 'One job per message, 3 tries, then the dead-letter queue.' } ] },
    ] },
    { t: 'Understand the message', p: 'A rule engine and your catalogue words give an intent: order, status, price, booking, complaint, quote…', f: 'workers/intent-classifier.worker.ts · services/intent' },
    { q: 'Who handles it?', arms: [
      { label: 'Blocked customer', steps: [ { kind: 'end', tone: 'stop', t: 'Stops here' } ] },
      { label: 'Quote · complaint · support', steps: [ { t: 'Commerce workflow', p: 'See the commerce diagram.' } ] },
      { label: 'Order status', steps: [ { t: 'Looks up the reference', p: 'Templated answer, no AI.' } ] },
      { label: 'Everything else', steps: [ { t: 'The assistant', p: 'Reads catalogue, stock, zones, open order and history.', f: 'services/assistant' } ] },
    ] },
    { q: 'What does the assistant decide?', arms: [
      { label: 'Answer', steps: [ { kind: 'guard', t: 'Grounded in your data?', p: 'Prices, stock and fees must match. Below your floor price goes to you.' } ] },
      { label: 'Not sure', steps: [ { t: 'Ask the customer', p: 'At most two questions.' } ] },
      { label: 'Order', steps: [ { t: 'Write the order', p: 'Held across turns until complete, then created once.' } ] },
      { label: 'Booking', steps: [ { t: 'Offer free slots', p: 'Only slots the server computed as free.' } ] },
      { label: 'Pay (Autonomous)', steps: [ { t: 'Send a payment link', p: 'For the order balance.' } ] },
    ] },
    { q: 'Allowed to send on its own?', arms: [
      { label: 'Yes: Grounded auto or Autonomous, confident ≥ 0.8', steps: [
        { kind: 'guard', t: 'Last check before sending', p: 'Owner has not taken over, recipient unchanged, inside the 24 h window (else a template).' },
        { kind: 'end', tone: 'ok', t: 'Sent from the shop’s own number' } ] },
      { label: 'No: Draft only, low confidence, or policy', steps: [
        { t: 'Draft saved, holding reply sent', p: 'The chat is marked "Needs you" with the reason.' },
        { kind: 'end', tone: 'sig', t: 'Owner decides' } ] },
    ] },
  ],
  side: [
    { h: 'ASSISTANT MODES', items: ['Off: nothing is sent', 'Draft only: you approve every reply', 'Grounded auto: sends answers that match your data', 'Autonomous: also creates orders and sends payment links (needs owner consent)'] },
    { h: 'SAFETY CHECKS', items: ['Webhook signature', 'Each message is handled once', 'Owner takeover silences the assistant', 'Floor price and grounding', 'Busy shops cannot starve quiet ones (tenant fairness)'] },
    { h: 'IF IT FAILS', items: ['3 tries, then dead letter: the chat is flagged for you', 'Sends survive a restart (durable outbound recovery)'] },
  ],
});

FLOWS.push({
  id: 'paylink', title: 'Payment link, paid through Paystack',
  sub: 'A link goes to the customer, Paystack takes Mobile Money or card, and the order only turns paid after Flowdesk asks Paystack itself whether the money arrived.',
  src: 'payment-links.service · billing.route (webhook) · paystack-receipts · paystack-settlement · paystack-settlement.worker',
  status: { v: 'works', note: 'Database tests: Paystack settlement 36/37 (crashes, retries, duplicates, Redis loss, killed processes), payment relationships 15/16. Both misses replay an old migration and need a historical fixture.' },
  flow: [
    { kind: 'trig', tag: 'API · ASSISTANT · INVOICE', t: 'A payment link is asked for', p: 'You press "Payment link", the assistant checks out in Autonomous mode, or an invoice is sent.', f: 'modules/payments/payment-links.service.ts:202' },
    { kind: 'guard', t: 'Checks before any money moves', p: 'Amount within GHS limits, the person may take payments, payouts are set up (Paystack subaccount).' },
    { q: 'Is there already an open link for this order and amount?', arms: [
      { label: 'Yes', steps: [ { t: 'Reuse it', p: 'No second link, even if two people press at once.' } ] },
      { label: 'No', steps: [ { t: 'Create it at Paystack', p: 'Recorded as "initialising" first, so a crash half way is caught and sent to review.' } ] },
    ] },
    { t: 'Link sent in the chat', p: 'Sent once per order (idempotent key), from the shop’s number.' },
    { kind: 'trig', tag: 'WEBHOOK', t: 'Paystack says "charge.success"', p: 'Signature checked. Stored first, answered second: if saving fails Paystack is told to retry.', f: 'paystack-receipts.ts · every event stored once' },
    { t: 'Settlement worker asks Paystack to verify', p: 'Every 3 seconds it picks up new receipts and verifies the charge with Paystack directly.', f: 'workers/paystack-settlement.worker.ts' },
    { q: 'Does the money match?', arms: [
      { label: 'Exact amount, right shop, in time', steps: [
        { t: 'Order paid, payment recorded', p: 'Payment request PAID, settlement saved.' },
        { kind: 'end', tone: 'ok', t: 'Receipt sent to the customer' } ] },
      { label: 'Too little · too much · late · reversed · wrong shop', steps: [
        { kind: 'end', tone: 'sig', t: 'Held for review with the reason' } ] },
      { label: 'Paystack still pending', steps: [ { kind: 'end', tone: 'stop', t: 'Waits and checks again' } ] },
    ] },
  ],
  side: [
    { h: 'RETRIES', items: ['Receipt: 6 tries, 30 s doubling to 15 min, then review', 'Customer receipt message: 5 tries, then review', 'A link stuck "initialising" over 30 s goes to review'] },
    { h: 'GAPS', items: ['!Unpaid links never switch to "Expired": the expiry job (expireStaleLinks) is written but nothing runs it. A late payment is still caught and held for review.'] },
  ],
});

FLOWS.push({
  id: 'screenshot', title: 'A MoMo screenshot, checked by you',
  sub: 'Customers often pay by MoMo and send a screenshot. Flowdesk never counts a screenshot as money: it holds it for the owner to confirm.',
  src: 'text-receipt.worker · whatsapp-media-receipt · screenshot-claims · payments.service · notifications',
  status: { v: 'works', note: 'Unit tests pass for detection, claims, the review queue and confirming. Database tests: text receipts 17/17, media 34/35 + 1/1 (the one miss needs a historical-upgrade fixture, not a bug).' },
  flow: [
    { kind: 'trig', tag: 'WEBHOOK', t: 'Customer sends a photo', p: 'Saved to a durable inbox before WhatsApp is told "received", so nothing is lost on a restart.', f: 'modules/webhook/text-receipts.ts' },
    { t: 'Photo archived', p: 'Copied from WhatsApp to storage (S3). 12 tries with back-off.', f: 'workers/whatsapp-media-receipt.ts' },
    { q: 'Looks like a payment screenshot?', arms: [
      { label: 'Yes: caption, size, and an unpaid order', steps: [
        { kind: 'guard', t: 'Recorded as a claim, GHS 0', p: 'Confidence "claimed", never "paid". The chat is marked "Needs you".' } ] },
      { label: 'No', steps: [ { kind: 'end', tone: 'stop', t: 'Kept as a normal photo' } ] },
    ] },
    { t: 'Owner opens Payments → To check', p: 'Compares with the MoMo SMS on their phone.', f: 'GET /payments/review-queue' },
    { q: 'Owner decides', arms: [
      { label: 'Confirm with amount', steps: [
        { t: 'Payment confirmed once', p: 'Double taps cannot count it twice. Order and customer totals updated.' },
        { kind: 'end', tone: 'ok', t: 'Customer thanked · owner alert · live update' } ] },
      { label: 'Not received', steps: [ { kind: 'end', tone: 'sig', t: 'Stays unpaid' } ] },
    ] },
  ],
  side: [
    { h: 'WHY IT WORKS THIS WAY', items: ['A screenshot can be edited. Only the owner, or Paystack, can say money arrived.', 'Refunds are recorded silently: no "thank you for paying" on money going out.'] },
  ],
});

FLOWS.push({
  id: 'order', title: 'An order, from paid to delivered',
  sub: 'Once an order exists, a workflow follows it step by step and sends the customer the right message at each step.',
  src: 'workflows/workflow.worker · workflow.contract · orders.service · fulfillment-recovery · notifications',
  status: { v: 'works', note: 'Database tests: workflow execution 6/6, batch reliability 16/16, delivery authorisation 13/13. Competing schedulers record one transition.' },
  flow: [
    { kind: 'trig', tag: 'EVERY SECOND', t: 'The workflow ticks', p: 'Up to 12 due workflows advance per tick. Two servers cannot advance the same one.', f: 'modules/workflows/workflow.worker.ts:237' },
    { kind: 'guard', t: 'Still valid?', p: 'Shop active, your rules unchanged, deadline not passed. Otherwise it stops and asks you.' },
    { q: 'Where is the order?', arms: [
      { label: 'Not paid', steps: [ { t: 'Payment requested', p: 'Paid means Paystack settled the full total, or you confirmed it.' } ] },
      { label: 'Paid', steps: [ { t: 'Released to preparation', p: 'Preparing → Ready, with an assigned staff member.' } ] },
    ] },
    { q: 'Pickup or delivery?', arms: [
      { label: 'Pickup', steps: [ { t: 'Picked up' } ] },
      { label: 'Delivery', steps: [ { t: 'Dispatched → delivered', p: 'Proof of delivery photo kept, then deleted on schedule.' } ] },
    ] },
    { t: 'Status messages to the customer', p: 'Each status change creates a task: notify the customer, alert you on low stock. 12 tries, then marked failed.', f: 'workers/fulfillment-recovery.ts' },
    { kind: 'end', tone: 'ok', t: 'Completed once the "fulfilled" message is confirmed delivered' },
  ],
  side: [
    { h: 'MESSAGES ARE SKIPPED WHEN', items: ['Shop is paused', 'Customer is blocked', 'You are replying yourself', 'Outside 24 h and no template', 'Plan allowance used up'] },
    { h: 'OWNER ALERTS', items: ['New order (at most every 10 min)', 'Low stock (every 2 h)', 'Payment (every 15 min)', 'Skipped alerts are counted into the next one'] },
  ],
});

FLOWS.push({
  id: 'commerce', title: 'Quotes, invoices and reminders',
  sub: 'For custom orders and services: a quote, an invoice when it is accepted, and polite reminders until it is paid, only with the customer’s consent.',
  src: 'commerce.workflow · commerce.contract · commerce.reminders · commerce.returns · commerce.cases',
  status: { v: 'works', note: 'Database tests: commerce completion 12/13, commerce execution 3/4. The misses replay old migrations. The reminder test passes on its own; it can time out when run right after other suites.' },
  flow: [
    { kind: 'trig', tag: 'CHAT OR DASHBOARD', t: 'A quote is asked for', p: 'From the chat, or created by you in the dashboard.', f: 'modules/commerce/commerce.workflow.ts:61' },
    { q: 'Can it be priced from your catalogue?', arms: [
      { label: 'Yes', steps: [ { t: 'Quote sent to the customer', p: 'Waits for ACCEPT or DECLINE. Expires on its date.' } ] },
      { label: 'Needs you', steps: [ { t: 'Draft for you to review', p: 'You offer or decline it.' } ] },
    ] },
    { t: 'Customer accepts', p: 'Order and invoice created together, invoice sent in the chat.' },
    { kind: 'trig', tag: 'EVERY 20 SECONDS', t: 'Reminder check', p: 'Finds issued invoices that are due and past your interval (1 to 30 days).', f: 'commerce.reminders.ts:113' },
    { q: 'Should this reminder go?', arms: [
      { label: 'Paid · cancelled · reminders off · no consent', steps: [ { kind: 'end', tone: 'stop', t: 'Cancelled, with the reason' } ] },
      { label: 'No approved template, chat closed', steps: [ { kind: 'end', tone: 'stop', t: 'Waits up to 7 days, then cancels' } ] },
      { label: 'OK', steps: [ { kind: 'end', tone: 'ok', t: 'Reminder sent, once' } ] },
    ] },
  ],
  side: [
    { h: 'CUSTOMER CAN TYPE', items: ['STOP PAYMENT REMINDERS', 'START / STOP ORDER FOLLOWUPS', 'ACCEPT or DECLINE a quote'] },
    { h: 'ALSO HERE', items: ['Complaints and returns open a case for you', 'An approved partial return puts stock back and tells the customer'] },
    { h: 'GAPS', items: ['!The quote and reminder rules are tested only with the database tests, not unit tests.'] },
  ],
});

FLOWS.push({
  id: 'booking', title: 'A booking, held, confirmed and reminded',
  sub: 'Salons, tailors and studios: only free times are offered, a deposit can hold the slot, and the customer is reminded before the visit.',
  src: 'bookings/service.visits · service.schedule · availability · service.billing · service.notices',
  status: { v: 'works', note: 'Database tests: service operations 12/12 (deposit, reschedule, last slot, expiry, approval, staff stages). Unit tests pass for availability and the booking gate.' },
  flow: [
    { kind: 'trig', tag: 'CHAT OR DASHBOARD', t: 'A time is chosen', p: 'From slots the server computed as free (staff, rooms, opening hours).', f: 'modules/bookings/service.visits.ts:76' },
    { q: 'Deposit or your approval needed?', arms: [
      { label: 'Yes', steps: [ { t: 'Slot held until a deadline', p: 'Invoice for the deposit sent.' } ] },
      { label: 'No', steps: [ { kind: 'end', tone: 'ok', t: 'Confirmed straight away' } ] },
    ] },
    { kind: 'trig', tag: 'EVERY SECOND', t: 'Hold check', p: 'Deposit verified and approved?', f: 'service.visits.ts:169' },
    { q: 'By the deadline?', arms: [
      { label: 'Yes', steps: [ { kind: 'end', tone: 'ok', t: 'Confirmed' } ] },
      { label: 'No', steps: [ { kind: 'end', tone: 'stop', t: 'Hold expires, slot freed' } ] },
      { label: 'Paid after it closed', steps: [ { kind: 'end', tone: 'sig', t: 'Late payment, for you to review' } ] },
    ] },
    { t: 'Reminder before the visit', p: 'At your reminder time. Consent, 24 h window and template are checked.', f: 'service.notices.ts:139' },
    { t: 'On the day', p: 'Check in → start → complete, or no-show after the grace minutes.' },
  ],
  side: [
    { h: 'RULES YOU SET', items: ['Deposit amount', 'Reminder minutes before', 'No reschedule inside your notice time', 'No-show after N minutes'] },
  ],
});

FLOWS.push({
  id: 'insights', title: 'The morning summary',
  sub: 'Each morning Flowdesk writes yesterday in a few lines: what sold, what is owed, what needs you. Every figure is checked before it is shown.',
  src: 'queues/insights.queue · workers/insights.worker · daily-insights.service',
  status: { v: 'partial', note: '17 unit tests pass on figure checking and the fallback. The scheduler and the WhatsApp send have no test, and WhatsApp only arrives inside the owner’s 24 h window.' },
  flow: [
    { kind: 'trig', tag: 'DAILY 06:20 UTC', t: 'One job per shop that wants it', f: 'queues/insights.queue.ts' },
    { t: 'Collect yesterday’s facts', p: 'Sales, orders, unpaid, bookings.' },
    { t: 'Write the summary', p: 'AI writes it, then every number is checked against the facts. If any is wrong, a plain template is used instead.', f: 'daily-insights.service.ts:59' },
    { q: 'Anything happened?', arms: [
      { label: 'No', steps: [ { kind: 'end', tone: 'stop', t: 'Nothing sent (no "nothing happened" spam)' } ] },
      { label: 'Yes', steps: [ { kind: 'end', tone: 'ok', t: 'On the dashboard · optionally on WhatsApp' } ] },
    ] },
  ],
  side: [
    { h: 'KNOWN LIMIT', items: ['!WhatsApp delivery is plain text, so it only arrives while the owner’s 24 h chat window is open. The dashboard is the default. A Meta template would fix it.'] },
  ],
});

FLOWS.push({
  id: 'billing', title: 'Trial, plan and billing',
  sub: 'Fourteen days on the Business plan, then the plan you pay for through Paystack. Limits are checked on every send, seat and product.',
  src: 'services/plan · billing.route · billingCheckout.route · billing-subscription.route · plan-schedule',
  status: { v: 'works', note: 'Unit tests pass for trial, plan schedule, subscription webhook, endpoints and usage. Plan changes are applied on the next request, by design.' },
  flow: [
    { kind: 'trig', tag: 'SIGN UP', t: 'Trial starts', p: 'Business plan features for 14 days, plus 48 h grace.', f: 'services/plan/plan.service.ts:188' },
    { t: 'Owner picks a plan', p: 'Paystack checkout. Flowdesk remembers what was bought for 24 h.' },
    { kind: 'trig', tag: 'WEBHOOK', t: 'Paystack confirms the charge', p: 'Matched to the shop and amount, used once. Wrong shop or amount is refused.' },
    { q: 'What happened?', arms: [
      { label: 'New plan paid', steps: [ { kind: 'end', tone: 'ok', t: 'Plan switched' } ] },
      { label: 'Renewal paid', steps: [ { kind: 'end', tone: 'ok', t: 'Keeps going' } ] },
      { label: 'Payment failed', steps: [ { kind: 'end', tone: 'sig', t: '3 days grace, then limited' } ] },
    ] },
    { t: 'Downgrade · cancel · pause', p: 'Takes effect at the end of the paid period, applied the next time the shop is used.' },
  ],
  side: [
    { h: 'LIMITS', items: ['Conversations a month', 'Orders a month', 'Staff seats', 'Products'] },
    { h: 'NOTE', items: ['The scheduled change and the grace live in Redis. If Redis is wiped they are lost and the shop keeps its current plan (safe side, but needs watching).'] },
  ],
});

FLOWS.push({
  id: 'team', title: 'Staff invites and catalogue import',
  sub: 'Two owner tools that run on their own once started: inviting a helper by phone, and loading a product list from a spreadsheet.',
  src: 'modules/staff · modules/products/catalogue-import',
  status: { v: 'partial', note: 'Unit tests pass for invites, roles and the spreadsheet reader. Gaps on the right are small but real.' },
  flow: [
    { kind: 'trig', tag: 'OWNER', t: 'Invite a helper by phone', f: 'staff.service.ts:153' },
    { kind: 'guard', t: 'Not already staff, seat free on the plan' },
    { t: 'Invite link created, valid 7 days', p: 'Emailed to the owner and sent on WhatsApp if the chat is open. The owner can also copy it.' },
    { kind: 'end', tone: 'ok', t: 'Helper sets a password and signs in with their phone' },
    { kind: 'trig', tag: 'OWNER', t: 'Upload a product spreadsheet', f: 'catalogue-import.service.ts:91' },
    { t: 'Preview first', p: 'Up to 2,000 rows, errors shown per row. Plan product limit checked for the whole file.' },
    { kind: 'end', tone: 'ok', t: 'Products created or updated' },
  ],
  side: [
    { h: 'GAPS', items: ['!Two invites sent at the same moment can pass the seat check together.', '!Stock changed by import is not logged as a stock movement, so it does not trigger a low-stock alert.', '!Import tests cover the file reader only.'] },
  ],
});

const SUMMARY = {
  sub: 'Everything below was read from the code and checked by running its tests on this machine, with dummy keys and a throwaway database. No live WhatsApp, Paystack or customer data was touched.',
  tests: [
    ['991 / 991', 'unit tests pass (75 files)'],
    ['219 / 225', 'database tests pass (15 suites on real Postgres and Redis)'],
    ['5', 'fail here only because they replay old migrations and need historical seed databases that were not built', true],
    ['4 gaps', 'Link expiry never runs · morning summary needs the 24 h window · invite seat race · import skips the stock log', true],
  ],
};
