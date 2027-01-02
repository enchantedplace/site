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

const WALK_COLUMNS = ['id', 'status', 'date', 'time', 'title', 'letter', 'area', 'guide', 'price', 'places', 'minimum', 'reminded'];
const REG_COLUMNS = ['id', 'created', 'status', 'walk', 'name', 'email', 'phone', 'places', 'note', 'amount', 'stripe session', 'paid at'];

// A first example, so the columns explain themselves. Only walks marked "open" show on the site.
const FIRST_WALKS = [
  ['example-walk', 'draft', '2027-12-31', '10:00 to 11:30 am', 'An example walk', 'The invitation people read when they open the letter.', 'Vancouver', 'Cyndi', 65, 6, 4, ''],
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
      SpreadsheetApp.newDataValidation().requireValueInList(['draft', 'open', 'closed'], true).setAllowInvalid(false).build());
  }
  if (!book.getSheetByName('Registrations')) {
    const regs = book.insertSheet('Registrations');
    regs.getRange(1, 1, 1000, REG_COLUMNS.length).setNumberFormat('@');
    regs.appendRow(REG_COLUMNS);
    regs.setFrozenRows(1);
  }
  const running = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'checkPayments'; });
  if (!running) ScriptApp.newTrigger('checkPayments').timeBased().everyMinutes(10).create();
}

/* ---------- What the website calls ---------- */

function doGet() {
  return reply(function () {
    const regs = readRows('Registrations');
    return {
      walks: readRows('Walks').filter(isOpen)
        .sort(function (a, b) { return a.date < b.date ? -1 : 1; })
        .map(function (w) {
          return {
            id: w.id, date: w.date, time: w.time, title: w.title, letter: w.letter, area: w.area, guide: w.guide,
            price: Number(w.price), minimum: Number(w.minimum), places: Number(w.places), left: placesLeft(w, regs),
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

  return locked(function () {
    const walk = readRows('Walks').filter(function (w) { return w.id === body.walk && isOpen(w); })[0];
    if (!walk) return { error: 'closed' };
    const regs = readRows('Registrations');
    // The same person trying again replaces their own unpaid hold.
    regs.filter(function (r) { return r.status === 'held' && r.walk === walk.id && r.email.toLowerCase() === email.toLowerCase(); })
      .forEach(function (r) { r.status = letGo(r); });
    const left = placesLeft(walk, regs);
    if (places > left) return { error: 'full', left: left };

    const id = Utilities.getUuid();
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
    addRow('Registrations', {
      'id': id, 'created': now(), 'status': 'held', 'walk': walk.id, 'name': name, 'email': email,
      'phone': clean(body.phone, 60), 'places': places, 'note': clean(body.note, 2000),
      'amount': Number(walk.price) * places, 'stripe session': session.id,
    });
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

// Catches people who paid and closed the tab, frees unpaid places, and tells
// Cyndi a week ahead if a walk has not reached its minimum.
function checkPayments() {
  locked(function () {
    readRows('Registrations').filter(function (r) { return r.status === 'held'; }).forEach(function (r) {
      try { settle(r); } catch (err) { console.error(r.id + ': ' + err); } // one failure must not stop the rest
    });
    const regs = readRows('Registrations');
    const inAWeek = Utilities.formatDate(new Date(Date.now() + 7 * 864e5), TIMEZONE, 'yyyy-MM-dd');
    readRows('Walks').filter(function (w) { return isOpen(w) && w.date <= inAWeek && !w.reminded; }).forEach(function (w) {
      const paid = countPlaces(w, regs, ['paid']);
      if (paid >= Number(w.minimum)) return;
      MailApp.sendEmail({
        to: OWNER_EMAIL, subject: w.title + ': ' + paid + ' of ' + w.minimum + ' places a week before',
        body: 'The walk on ' + longDate(w.date) + ' has ' + paid + ' paid places and needs ' + w.minimum + '.\n\n'
          + 'If it will not run: set it to "closed" in the sheet, refund each payment in Stripe, and write to the guests.',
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
        'If fewer than ' + walk.minimum + ' people register, or we cancel for weather, you\'ll get a full refund. '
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

// Registration closes at the end of the day before the walk.
function isOpen(w) { return w.status === 'open' && w.date > today(); }

function countPlaces(walk, regs, statuses) {
  return regs.reduce(function (sum, r) {
    return r.walk === walk.id && statuses.indexOf(r.status) >= 0 ? sum + Number(r.places) : sum;
  }, 0);
}
function placesLeft(walk, regs) { return Math.max(0, Number(walk.places) - countPlaces(walk, regs, ['paid', 'held'])); }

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
