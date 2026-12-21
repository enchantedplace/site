/*
 * Gatherings: hide each event the day after it ends (Vancouver time),
 * and show the empty line when nothing is left.
 */
(function () {
  'use strict';
  var list = document.querySelector('[data-events]');
  var empty = document.querySelector('[data-events-empty]');
  if (!list) return;

  // Today's date in Vancouver as YYYY-MM-DD
  var today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Vancouver', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());

  var left = 0;
  list.querySelectorAll('[data-ends]').forEach(function (ev) {
    if (ev.getAttribute('data-ends') < today) ev.hidden = true;
    else left++;
  });
  if (!left) { list.hidden = true; if (empty) empty.hidden = false; }
})();
