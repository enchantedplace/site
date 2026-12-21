// Sign-up and inquiry forms (Guide with us, Start a conversation).
// Each form carries data-form. With data-endpoint set (a Formspree form URL),
// answers are sent straight to hi@enchanted.place and the visitor stays on the page.
// Without it, the form opens a ready-to-send email instead.
// Per-form text: data-thanks (success line), data-mail-subject (email subject,
// followed by the Name field), data-consent-line (closing line in the email).
(function () {
  var forms = document.querySelectorAll('[data-form]');
  Array.prototype.forEach.call(forms, function (form) {
    var endpoint = form.getAttribute('data-endpoint');
    var status = form.querySelector('[data-form-status]');
    var note = form.querySelector('[data-form-note]');
    var thanks = form.getAttribute('data-thanks') || 'Thank you. Your note reached us, and we will write to you soon.';
    var subject = form.getAttribute('data-mail-subject') || 'Message';
    var consentLine = form.getAttribute('data-consent-line') || '';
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
            say(thanks);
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
      if (consentLine) lines.push('', consentLine);
      window.location.href = 'mailto:hi@enchanted.place'
        + '?subject=' + encodeURIComponent(subject + ': ' + (data.get('Name') || ''))
        + '&body=' + encodeURIComponent(lines.join('\n'));
    });
  });
})();
