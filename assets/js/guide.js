// Guide sign-up: builds a ready-to-send email from the form.
// Swap this for a form service (Google Form, Formspree) later without changing the fields.
(function () {
  var form = document.querySelector('[data-guide-form]');
  if (!form) return;
  form.addEventListener('submit', function (e) {
    if (!form.checkValidity()) return;
    e.preventDefault();
    var data = new FormData(form);
    var lines = [];
    var seen = {};
    data.forEach(function (value, key) {
      if (key === 'Consent') return;
      if (!String(value).trim()) return;
      if (seen[key] !== undefined) { lines[seen[key]] += ', ' + value; return; }
      seen[key] = lines.length;
      lines.push(key + ': ' + value);
    });
    lines.push('', 'I agree that enchanted.place may keep these details to contact me about guiding.');
    var name = data.get('Name') || '';
    var href = 'mailto:hi@enchanted.place'
      + '?subject=' + encodeURIComponent('Guide sign-up: ' + name)
      + '&body=' + encodeURIComponent(lines.join('\n'));
    window.location.href = href;
  });
})();
