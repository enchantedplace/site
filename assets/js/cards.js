// About: Start here cards. Swipe or scroll works on its own (scroll-snap);
// the arrow buttons move one card at a time and turn off at either end.
(function () {
  var wrap = document.querySelector('[data-cards]');
  if (!wrap) return;
  var track = wrap.querySelector('[data-cards-track]');
  var prev = wrap.querySelector('[data-cards-prev]');
  var next = wrap.querySelector('[data-cards-next]');
  function step() {
    var card = track.querySelector('li');
    return card ? card.getBoundingClientRect().width + 24 : track.clientWidth;
  }
  function update() {
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
  next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
