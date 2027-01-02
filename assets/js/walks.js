/*
 * Small walks: each open date arrives as a letter. Opening one shows the
 * invitation and the registration form; payment happens on Stripe's page.
 * Dates, places and payments come from registration/Code.gs (data-endpoint).
 */
(function () {
  'use strict';
  var root = document.querySelector('[data-walks]');
  if (!root) return;
  var endpoint = root.getAttribute('data-endpoint');
  var find = function (name) { return root.querySelector('[data-' + name + ']'); };
  var message = find('message'), none = find('none'), list = find('list');
  var letter = find('letter'), form = find('register'), status = find('status'), done = find('done');
  var button = form.querySelector('button[type="submit"]');
  var walks = [], current = null;

  function day(walk, options) {
    options.timeZone = 'UTC';
    return new Intl.DateTimeFormat('en-CA', options).format(new Date(walk.date + 'T12:00:00Z'));
  }
  function longDay(walk) { return day(walk, { weekday: 'long', month: 'long', day: 'numeric' }); }
  function places(n) { return n + (n === 1 ? ' place' : ' places'); }
  function people(n) { return n + (n === 1 ? ' person' : ' people'); }
  function money(n) { return '$' + (n % 1 ? n.toFixed(2) : n); }
  function say(text) { message.textContent = text; message.hidden = !text; }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // A plain-text body keeps this a simple request, which Apps Script requires.
  function call(body) {
    return fetch(endpoint, body ? { method: 'POST', body: JSON.stringify(body) } : undefined)
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
      .then(function (data) { if (data.error === 'server') throw new Error('server'); return data; });
  }

  /* ---------- The letters ---------- */

  function draw() {
    list.textContent = '';
    walks.forEach(function (walk) {
      var item = el('li', 'envelope' + (walk.left || !walk.open ? '' : ' envelope--full'));
      var open = el('button', 'envelope-open');
      open.type = 'button';
      open.setAttribute('aria-expanded', String(walk === current));
      open.setAttribute('aria-controls', 'walk-letter');
      var seal = el('img', 'envelope-seal');
      seal.src = '/assets/images/wax-seal.png';
      seal.alt = '';
      open.appendChild(seal);
      open.appendChild(el('span', 'envelope-date', day(walk, { month: 'long', day: 'numeric' })));
      open.appendChild(el('span', 'envelope-title', walk.title));
      open.appendChild(el('span', 'envelope-meta', walk.time + ' · ' + walk.area));
      open.appendChild(el('span', 'envelope-from', 'from ' + walk.guide));
      open.appendChild(el('span', 'envelope-left', !walk.open ? 'Registration opens soon' : walk.left ? places(walk.left) + ' left' : 'This circle is full'));
      open.addEventListener('click', function () { show(walk); });
      item.appendChild(open);
      list.appendChild(item);
    });
    list.hidden = !walks.length;
    none.hidden = !!walks.length;
  }

  function load() {
    return call().then(function (data) {
      walks = data.walks;
      say('');
      draw();
    });
  }

  function show(walk) {
    current = walk;
    done.hidden = true;
    letter.hidden = false;
    find('when').textContent = longDay(walk) + ' · ' + walk.time + ' · ' + walk.area;
    find('title').textContent = walk.title;
    find('body').textContent = walk.letter;
    find('guide').textContent = walk.guide;
    find('price').textContent = money(walk.price) + ' per person';
    find('minimum').textContent = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'][walk.minimum] || walk.minimum;
    form.hidden = !walk.open || !walk.left;
    find('soon').hidden = walk.open;
    find('full').hidden = !walk.open || !!walk.left;
    // Offer only the ways to pay that work for this walk; with one, choose it.
    var ways = Array.prototype.filter.call(form.elements.pay, function (radio) {
      var works = walk[radio.value];
      radio.disabled = !works;
      radio.parentNode.hidden = !works;
      if (!works) radio.checked = false;
      return works;
    });
    if (ways.length === 1) ways[0].checked = true;
    find('pay').hidden = ways.length < 2;
    var select = form.elements.places;
    var before = Number(select.value) || 1;
    select.textContent = '';
    for (var n = 1; n <= Math.min(walk.left, 4); n++) select.add(new Option(people(n), n, n === before, n === before));
    total();
    status.textContent = '';
    draw();
    find('title').focus({ preventScroll: true });
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    letter.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  function total() {
    var sum = money(current.price * Number(form.elements.places.value || 1));
    var transfer = form.elements.pay.value === 'etransfer';
    button.textContent = transfer ? 'Register, then e-transfer ' + sum : 'Register and pay ' + sum;
    find('pay-note').textContent = (transfer
      ? 'We hold your place for two days while you send the e-transfer. The next screen and an email tell you where to send it.'
      : 'You pay by card on Stripe’s secure page, in Canadian dollars. Your place is held while you do.')
      + ' Registration is with Enchanted Place Inc.';
  }
  form.addEventListener('change', total);

  find('close').addEventListener('click', function () {
    var index = walks.indexOf(current);
    current = null;
    letter.hidden = true;
    draw();
    if (list.children[index]) list.children[index].firstChild.focus();
  });

  /* ---------- Registering ---------- */

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    button.disabled = true;
    status.textContent = 'Holding your place…';
    call({
      action: 'register', walk: current.id, name: f.name.value, email: f.email.value, phone: f.phone.value,
      places: Number(f.places.value), note: f.note.value, pay: f.pay.value, agreed: f.agreed.checked, website: f.website.value
    }).then(function (data) {
      if (data.url) {
        status.textContent = 'Your place is held for 30 minutes. Opening the payment page…';
        window.location.href = data.url;
        return;
      }
      if (data.etransfer) {
        var t = data.etransfer;
        form.reset();
        thank('Your place is held.', 'To confirm it, send ' + money(t.amount) + ' by Interac e-transfer to ' + t.to + ' within ' + t.days
          + ' days, with the message ' + t.code + '. We have emailed you these details, and will write again once it arrives.');
        return load().catch(function () {}); // the registration is safe even if the dates fail to refresh
      }
      if (data.error === 'waiting') {
        status.textContent = 'We are already holding a place for this email. The e-transfer details are in your inbox. To change it, write to hi@enchanted.place.';
        return;
      }
      if (data.error === 'full' || data.error === 'closed') {
        var id = current.id;
        return load().then(function () {
          var fresh = walks.filter(function (w) { return w.id === id; })[0];
          if (!fresh) {
            current = null;
            letter.hidden = true;
            say('That walk has just closed. Nothing was charged.');
            return;
          }
          show(fresh);
          status.textContent = fresh.left ? 'Only ' + places(fresh.left) + ' left now. Nothing was charged.' : '';
        });
      }
      status.textContent = 'Please check your name and email, then try again. Nothing was charged.';
    }).catch(function () {
      status.textContent = 'Something went wrong, and nothing was charged. Please try again, or write to hi@enchanted.place.';
    }).then(function () { button.disabled = false; });
  });
  // Coming back with the browser's back button can restore a disabled button.
  window.addEventListener('pageshow', function () { button.disabled = false; });

  /* ---------- Coming back from the payment page ---------- */

  function thank(title, text) {
    letter.hidden = true;
    done.hidden = false;
    find('done-title').textContent = title;
    find('done-text').textContent = text;
    find('done-title').focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center' });
  }

  function returned() {
    var match = /^#(place|return)-([\w-]+)$/.exec(window.location.hash);
    if (!match || !endpoint) return false;
    history.replaceState(null, '', window.location.pathname);
    say('One moment…');
    call({ action: match[1] === 'place' ? 'confirm' : 'release', id: match[2] }).then(function (data) {
      // Whatever page they came back through, Stripe's answer decides.
      if (data.status === 'paid') {
        thank('There is a place for you.', data.walk.title + ', ' + longDay(data.walk) + ', ' + data.walk.time
          + '. A confirmation is on its way to your email. We will write again two days before, with the meeting place.');
      } else if (match[1] === 'place') {
        thank('We are still checking your payment.', 'You will get an email as soon as it arrives. If nothing comes within the hour, write to hi@enchanted.place.');
      }
      return load().then(function () {
        if (match[1] === 'return' && data.status !== 'paid') say('You left the payment page, so nothing was charged and your place was let go. The letters are still here.');
      });
    }).catch(function () {
      say('We could not check your registration just now. If you paid, a confirmation will reach your email. You can also write to hi@enchanted.place.');
    });
    return true;
  }
  window.addEventListener('hashchange', returned);

  if (!endpoint) {
    var today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Vancouver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    walks = JSON.parse(find('listed').textContent).filter(function (w) { return w.date > today; });
    say('');
    draw();
    return;
  }
  if (!returned()) {
    load().catch(function () {
      say('The dates could not be loaded just now. Please try again in a moment, or write to hi@enchanted.place.');
    });
  }
})();
