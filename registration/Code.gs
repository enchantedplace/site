/**
 * enchanted.place walk registration.
 *
 * Lives inside a Google Sheet (Extensions > Apps Script). The sheet holds the
 * walks and the registrations; this script lets the website read the open walks,
 * hold places, and send people to Stripe to pay. Setup steps: README.md beside this file.
 *
 * The Stripe key is never written here. It goes in Project Settings > Script
 * properties, as STRIPE_KEY.
 */
const SITE = 'https://enchanted.place/walks/';
const OWNER_EMAIL = 'hi@enchanted.place';
const TIMEZONE = 'America/Vancouver';
const HOLD_MINUTES = 31; // Stripe's shortest payment window is 30 minutes
const MAX_PLACES = 4;    // most places one person can register at once
const ETRANSFER_DAYS = 2; // how long an e-transfer may take to arrive

const WALK_COLUMNS = ['id', 'status', 'date', 'time', 'title', 'letter', 'area', 'guide', 'price', 'places', 'minimum', 'reminded'];
const REG_COLUMNS = ['id', 'created', 'status', 'walk', 'name', 'email', 'phone', 'places', 'note', 'amount', 'stripe session', 'paid at', 'reminded'];

// The walks the sheet starts with. On the site, "listed" walks show their letter
// without registration, and "open" walks take registrations.
const FIRST_WALKS = [
  ["feb-13", "open", "2027-02-13", "10:00 to 11:30 am", "Love Letters to the Living: A Letter to Yourself", "Before Valentine’s Day, come and write a love letter to someone who is always with you. We’ll walk slowly, find something in the forest that is easy to love, and borrow that tenderness for a letter to ourselves.\n\nNo one will read it but you. Tea to close.", "Vancouver", "Cyndi", "68", "6", "4", ""],
  ["mar-13", "open", "2027-03-13", "10:00 to 11:30 am", "First Signs of Spring", "Spring begins before it looks like spring. Walk slowly and look for its first changes: a new leaf, fresh moss after rain, a bird you haven’t heard since autumn.\n\nThen write about something small that has begun in you.", "Vancouver", "Cyndi", "68", "6", "4", ""],
  ["apr-10", "open", "2027-04-10", "10:00 to 11:30 am", "The Questions of Spring", "A half-open leaf is neither bud nor leaf. In April the forest is full of things in the middle of becoming something else, and so are many of us.\n\nWe’ll walk, notice what is halfway, and write down the questions spring is asking.", "Vancouver", "Cyndi", "68", "6", "4", ""],
];

/* ---------- Setup ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Walks')
    .addItem('Set up this sheet', 'setup')
    .addItem('Check payments now', 'checkPayments')
    .addToUi();
}

function setup() {
  const book = SpreadsheetApp.getActive();
  if (!book.getSheetByName('Walks')) {
    const walks = book.insertSheet('Walks');
    // Plain text, so Sheets does not turn dates and times into something else.
    walks.getRange(1, 1, 200, WALK_COLUMNS.length).setNumberFormat('@');
    walks.appendRow(WALK_COLUMNS);
    FIRST_WALKS.forEach(function (row) { walks.appendRow(row); });
    walks.setFrozenRows(1);
    walks.getRange(2, 2, 199, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['draft', 'listed', 'open', 'closed'], true).setAllowInvalid(false).build());
  }
  if (!book.getSheetByName('Registrations')) {
    const regs = book.insertSheet('Registrations');
    regs.getRange(1, 1, 1000, REG_COLUMNS.length).setNumberFormat('@');
    regs.appendRow(REG_COLUMNS);
    regs.setFrozenRows(1);
    regs.getRange(2, 3, 999, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['held', 'e-transfer', 'paid', 'expired', 'refunded'], true).setAllowInvalid(false).build());
  }
  const running = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'checkPayments'; });
  if (!running) ScriptApp.newTrigger('checkPayments').timeBased().everyMinutes(10).create();
}

/* ---------- What the website calls ---------- */

function doGet() {
  return reply(function () {
    const regs = readRows('Registrations');
    return {
      walks: readRows('Walks').filter(isShown)
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; })
        .map(function (w) {
          return {
            id: w.id, date: w.date, time: w.time, title: w.title, letter: w.letter, area: w.area, guide: w.guide,
            price: Number(w.price), minimum: Number(w.minimum), places: Number(w.places), left: placesLeft(w, regs),
            open: isOpen(w), card: hasCard(), etransfer: takesEtransfer(w),
          };
        }),
    };
  });
}

function doPost(e) {
  return reply(function () {
    const body = JSON.parse(e.postData.contents);
    if (body.action === 'register') return register(body);
    if (body.action === 'confirm') return confirm(String(body.id));
    if (body.action === 'release') return release(String(body.id));
    return { error: 'unknown' };
  });
}

function register(body) {
  if (body.website) return { error: 'invalid' }; // hidden field that only bots fill in
  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const places = Number(body.places);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !body.agreed) return { error: 'invalid' };
  if (!(places >= 1 && places <= MAX_PLACES && places % 1 === 0)) return { error: 'invalid' };

  const byTransfer = body.pay === 'etransfer';

  return locked(function () {
    const walk = readRows('Walks').filter(function (w) { return w.id === body.walk && isOpen(w); })[0];
    if (!walk || !(byTransfer ? takesEtransfer(walk) : hasCard())) return { error: 'closed' };
    const regs = readRows('Registrations');
    const theirs = regs.filter(function (r) { return r.walk === walk.id && r.email.toLowerCase() === email.toLowerCase(); });
    if (theirs.some(function (r) { return r.status === 'e-transfer'; })) return { error: 'waiting' };
    // The same person trying again replaces their own unpaid card hold.
    theirs.filter(function (r) { return r.status === 'held'; })
      .forEach(function (r) { r.status = letGo(r); });
    const left = placesLeft(walk, regs);
    if (places > left) return { error: 'full', left: left };

    const id = Utilities.getUuid();
    const row = {
      'id': id, 'created': now(), 'walk': walk.id, 'name': name, 'email': email,
      'phone': clean(body.phone, 60), 'places': places, 'note': clean(body.note, 2000),
      'amount': Number(walk.price) * places,
    };
    if (byTransfer) {
      row.status = 'e-transfer';
      addRow('Registrations', row);
      sendEtransferEmails(row, walk);
      return { etransfer: { amount: row.amount, code: codeFor(row), to: OWNER_EMAIL, days: ETRANSFER_DAYS } };
    }
    const session = stripe('post', 'checkout/sessions', {
      'mode': 'payment',
      'submit_type': 'book',
      'payment_method_types[0]': 'card',
      'customer_email': email,
      'client_reference_id': id,
      'line_items[0][quantity]': places,
      'line_items[0][price_data][currency]': 'cad',
      'line_items[0][price_data][unit_amount]': Math.round(Number(walk.price) * 100),
      'line_items[0][price_data][product_data][name]': walk.title,
      'line_items[0][price_data][product_data][description]': longDate(walk.date) + ', ' + walk.time,
      'expires_at': Math.floor(Date.now() / 1000) + HOLD_MINUTES * 60,
      'success_url': SITE + '#place-' + id,
      'cancel_url': SITE + '#return-' + id,
    });
    row.status = 'held';
    row['stripe session'] = session.id;
    addRow('Registrations', row);
    return { url: session.url };
  });
}

// The visitor is back from Stripe. Ask Stripe, never the visitor, whether it is paid.
function confirm(id) {
  return locked(function () {
    const reg = findRegistration(id);
    if (!reg) return { error: 'unknown' };
    const status = settle(reg);
    const walk = findWalk(reg.walk) || {};
    return { status: status, walk: { title: walk.title, date: walk.date, time: walk.time } };
  });
}

// The visitor pressed "back" on the payment page: free the places now.
function release(id) {
  return locked(function () {
    const reg = findRegistration(id);
    if (!reg) return { error: 'unknown' };
    return { status: reg.status === 'held' ? letGo(reg) : reg.status, walk: { id: reg.walk } };
  });
}

/* ---------- Every ten minutes ---------- */

// Catches people who paid and closed the tab, frees unpaid card places, confirms
// e-transfers that Cyndi has marked "paid", and reminds Cyndi about late e-transfers
// and walks that have not reached their minimum a week ahead.
function checkPayments() {
  locked(function () {
    readRows('Registrations').filter(function (r) { return r.status === 'held'; }).forEach(function (r) {
      try { settle(r); } catch (err) { console.error(r.id + ': ' + err); } // one failure must not stop the rest
    });
    const regs = readRows('Registrations');
    regs.filter(function (r) { return r.status === 'paid' && !r['paid at']; }).forEach(markPaid);
    const late = Utilities.formatDate(new Date(Date.now() - ETRANSFER_DAYS * 864e5), TIMEZONE, 'yyyy-MM-dd HH:mm');
    regs.filter(function (r) { return r.status === 'e-transfer' && r.created < late && !r.reminded; }).forEach(function (r) {
      MailApp.sendEmail({
        to: OWNER_EMAIL, subject: 'Has this e-transfer arrived? ' + codeFor(r) + ', $' + r.amount,
        body: r.name + ' (' + r.email + ') registered ' + r.created + '.\n\n'
          + 'If it arrived, set the status to "paid" in the sheet and the confirmation goes out by itself. If not, write to them, or set it to "expired" to free the place.',
      });
      setCell('Registrations', r._row, 'reminded', now());
    });
    const inAWeek = Utilities.formatDate(new Date(Date.now() + 7 * 864e5), TIMEZONE, 'yyyy-MM-dd');
    readRows('Walks').filter(function (w) { return isOpen(w) && w.date <= inAWeek && !w.reminded; }).forEach(function (w) {
      const paid = countPlaces(w, regs, ['paid']);
      if (paid >= Number(w.minimum)) return;
      MailApp.sendEmail({
        to: OWNER_EMAIL, subject: w.title + ': ' + paid + ' of ' + w.minimum + ' places a week before',
        body: 'The walk on ' + longDate(w.date) + ' has ' + paid + ' paid places and needs ' + w.minimum + '.\n\n'
          + 'If it will not run: set it to "closed" in the sheet, refund each guest (Stripe or e-transfer), and write to them.',
      });
      setCell('Walks', w._row, 'reminded', now());
    });
  });
}

/* ---------- Payment state ---------- */

function settle(reg) {
  if (reg.status !== 'held') return reg.status;
  const session = stripe('get', 'checkout/sessions/' + encodeURIComponent(reg['stripe session']));
  if (session.payment_status === 'paid') return markPaid(reg);
  if (session.status === 'expired') {
    setCell('Registrations', reg._row, 'status', 'expired');
    return 'expired';
  }
  return 'held';
}

// End an unpaid payment page. If Stripe refuses, the person may have just paid, so look again.
function letGo(reg) {
  try {
    stripe('post', 'checkout/sessions/' + encodeURIComponent(reg['stripe session']) + '/expire', {});
  } catch (err) {
    return settle(reg);
  }
  setCell('Registrations', reg._row, 'status', 'expired');
  return 'expired';
}

function markPaid(reg) {
  setCell('Registrations', reg._row, 'status', 'paid');
  setCell('Registrations', reg._row, 'paid at', now());
  const walk = findWalk(reg.walk);
  const when = longDate(walk.date) + ', ' + walk.time;
  const count = reg.places + (Number(reg.places) === 1 ? ' person' : ' people');
  try {
    MailApp.sendEmail({
      to: reg.email, name: 'enchanted.place', replyTo: OWNER_EMAIL, subject: 'There is a place for you: ' + walk.title,
      body: [
        'Dear ' + reg.name + ',', '',
        'There is a place for you.', '',
        walk.title, when, walk.area + ', with ' + walk.guide,
        count + ', $' + reg.amount + ' CAD, paid ' + now(), '',
        'We will write again two days before with the meeting place and the way there.', '',
        'Bring layers and shoes you don\'t mind getting muddy. We walk in the rain. Sit mats and tea are with us.', '',
        'If fewer than ' + walk.minimum + ' people register, or we move or cancel the walk for any reason, you\'ll get a full refund. '
          + 'If you can no longer come, reply to this email. Up to seven days before the walk, we refund you in full. After that, you are welcome to give your place to a friend.', '',
        'Enchanted Place Inc.', OWNER_EMAIL,
      ].join('\n'),
    });
    MailApp.sendEmail({
      to: OWNER_EMAIL, replyTo: reg.email, subject: 'New registration: ' + walk.title,
      body: reg.name + ' (' + reg.email + (reg.phone ? ', ' + reg.phone : '') + ')\n' + count + ', $' + reg.amount + '\n' + when
        + (reg.note ? '\n\n' + reg.note : ''),
    });
  } catch (err) {
    console.error('Paid, but an email failed for ' + reg.id + ': ' + err);
  }
  return 'paid';
}

function sendEtransferEmails(reg, walk) {
  const when = longDate(walk.date) + ', ' + walk.time;
  const count = reg.places + (Number(reg.places) === 1 ? ' person' : ' people');
  MailApp.sendEmail({
    to: reg.email, name: 'enchanted.place', replyTo: OWNER_EMAIL, subject: 'Your place is held: ' + walk.title,
    body: [
      'Dear ' + reg.name + ',', '',
      'Your place is held for ' + ETRANSFER_DAYS + ' days. To confirm it, please send an Interac e-transfer:', '',
      'To: ' + OWNER_EMAIL, 'Amount: $' + reg.amount + ' CAD', 'Message: ' + codeFor(reg), '',
      walk.title, when, walk.area + ', with ' + walk.guide, count, '',
      'We will write to confirm once it arrives.', '',
      'Enchanted Place Inc.', OWNER_EMAIL,
    ].join('\n'),
  });
  MailApp.sendEmail({
    to: OWNER_EMAIL, replyTo: reg.email, subject: 'Waiting for an e-transfer: ' + codeFor(reg) + ', $' + reg.amount,
    body: reg.name + ' (' + reg.email + (reg.phone ? ', ' + reg.phone : '') + ')\n' + count + '\n' + walk.title + '\n' + when
      + (reg.note ? '\n\n' + reg.note : '') + '\n\nWhen it arrives, set the status to "paid" in the sheet. The confirmation goes out by itself.',
  });
}

// A short code for the e-transfer message, so each payment can be matched.
function codeFor(reg) { return reg.id.slice(0, 6).toUpperCase(); }

function stripe(method, path, params) {
  const key = PropertiesService.getScriptProperties().getProperty('STRIPE_KEY');
  if (!key) throw new Error('STRIPE_KEY is not set');
  const options = { method: method, headers: { Authorization: 'Bearer ' + key }, muteHttpExceptions: true };
  if (params) options.payload = params;
  const res = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, options);
  const data = JSON.parse(res.getContentText());
  if (res.getResponseCode() >= 300) throw new Error('Stripe: ' + (data.error && data.error.message));
  return data;
}

/* ---------- Helpers ---------- */

function today() { return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd'); }
function now() { return Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm'); }
function longDate(iso) { return Utilities.formatDate(new Date(iso + 'T20:00:00Z'), TIMEZONE, 'EEEE, MMMM d, yyyy'); }

function isShown(w) { return (w.status === 'open' || w.status === 'listed') && w.date > today(); }
function hasCard() { return !!PropertiesService.getScriptProperties().getProperty('STRIPE_KEY'); }
// Close to the walk there is no time to wait for an e-transfer.
function takesEtransfer(w) {
  return w.date > Utilities.formatDate(new Date(Date.now() + ETRANSFER_DAYS * 864e5), TIMEZONE, 'yyyy-MM-dd');
}

// Registration closes at the end of the day before the walk.
function isOpen(w) { return w.status === 'open' && w.date > today(); }

function countPlaces(walk, regs, statuses) {
  return regs.reduce(function (sum, r) {
    return r.walk === walk.id && statuses.indexOf(r.status) >= 0 ? sum + Number(r.places) : sum;
  }, 0);
}
function placesLeft(walk, regs) { return Math.max(0, Number(walk.places) - countPlaces(walk, regs, ['paid', 'held', 'e-transfer'])); }

// Trim, shorten, and stop a typed "=..." from running as a formula in the sheet.
function clean(value, max) {
  const text = String(value || '').trim().slice(0, max);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function readRows(sheetName) {
  const values = SpreadsheetApp.getActive().getSheetByName(sheetName).getDataRange().getDisplayValues();
  const head = values[0];
  return values.slice(1).map(function (v, i) {
    const row = { _row: i + 2 };
    head.forEach(function (h, c) { row[h] = v[c]; });
    return row;
  }).filter(function (r) { return r.id; });
}
function findWalk(id) { return readRows('Walks').filter(function (w) { return w.id === id; })[0]; }
function findRegistration(id) { return readRows('Registrations').filter(function (r) { return r.id === id; })[0]; }

function addRow(sheetName, data) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(sheetName);
  sheet.appendRow(REG_COLUMNS.map(function (c) { return data[c] === undefined ? '' : data[c]; }));
  SpreadsheetApp.flush();
}
function setCell(sheetName, row, column, value) {
  const columns = sheetName === 'Walks' ? WALK_COLUMNS : REG_COLUMNS;
  SpreadsheetApp.getActive().getSheetByName(sheetName).getRange(row, columns.indexOf(column) + 1).setValue(value);
  SpreadsheetApp.flush();
}

function locked(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return work(); } finally { lock.releaseLock(); }
}

function reply(work) {
  let data;
  try { data = work(); } catch (err) { console.error(err); data = { error: 'server' }; }
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
