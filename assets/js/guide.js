// Guide sign-up.
// With data-endpoint set (a Formspree form URL), answers are sent straight to hi@enchanted.place.
// Without it, the form opens a ready-to-send email instead.
(function () {
  var form = document.querySelector('[data-guide-form]');
  if (!form) return;
  var endpoint = form.getAttribute('data-endpoint');
  var status = form.querySelector('[data-form-status]');
  var note = form.querySelector('[data-form-note]');
  if (endpoint) {
    form.setAttribute('action', endpoint);
    form.removeAttribute('enctype');
    if (note) note.hidden = true;
  }
  function say(msg) { if (status) status.textContent = msg; }

  form.addEventListener('submit', function (e) {
    if (!form.checkValidity()) return;
    e.preventDefault();
    var data = new FormData(form);

    if (endpoint) {
      var button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      say('Sending…');
      fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('send failed');
          form.reset();
          say('Thank you. Your sign-up reached us, and we will write to you soon.');
        })
        .catch(function () {
          say('Something went wrong, so nothing was sent. Please try again, or write to hi@enchanted.place.');
        })
        .then(function () { if (button) button.disabled = false; });
      return;
    }

    var lines = [];
    var seen = {};
    data.forEach(function (value, key) {
      if (key === 'Consent' || key.charAt(0) === '_') return;
      if (!String(value).trim()) return;
      if (seen[key] !== undefined) { lines[seen[key]] += ', ' + value; return; }
      seen[key] = lines.length;
      lines.push(key + ': ' + value);
    });
    lines.push('', 'I agree that enchanted.place may keep these details to contact me about guiding.');
    window.location.href = 'mailto:hi@enchanted.place'
      + '?subject=' + encodeURIComponent('Guide sign-up: ' + (data.get('Name') || ''))
      + '&body=' + encodeURIComponent(lines.join('\n'));
  });
})();
