/*
 * Home page interactions
 *  - a soft amber light follows the pointer and dims as it sinks into the "water"
 *  - ripples spread on the water under the pointer
 *  - the sticky header turns light once the page scrolls past the opening
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-home]');
  if (!root) return;

  var glow = root.querySelector('.cursor-glow');
  var ripple = root.querySelector('.pointer-ripple');
  var header = root.querySelector('.home-header');
  var water = root.querySelector('.water');

  // Tweak these to change the light
  var GLOW_SIZE = 360;       // radius in px
  var GLOW_STRENGTH = 0.35;  // 0.1 – 0.9
  var GLOW_RGB = '226,167,94';
  var HEADER_LIGHT_AT = 610; // scrollY where the header turns light

  var state = { gx: 980, gy: 260, h: 0 };
  var frame = 0;

  glow.style.width = GLOW_SIZE * 2 + 'px';
  glow.style.height = GLOW_SIZE * 2 + 'px';
  glow.style.background =
    'radial-gradient(circle, rgba(' + GLOW_RGB + ',' + GLOW_STRENGTH + '), rgba(' +
    GLOW_RGB + ',' + GLOW_STRENGTH * 0.35 + ') 35%, rgba(' + GLOW_RGB + ',0) 70%)';

  function render() {
    frame = 0;
    var oceanH = water ? water.offsetHeight : 1220;
    var oceanTop = state.h ? state.h - oceanH : 1e9;
    var depth = state.gy - oceanTop;

    // f: full light above the water, fading as it sinks into the ocean
    var f = depth <= -360 ? 1 : depth >= 160 ? 0.1 : 1 - ((depth + 360) / 520) * 0.9;
    var inOcean = depth > 0;

    glow.style.opacity = f.toFixed(3);
    glow.style.transform =
      'translate(' + (state.gx - GLOW_SIZE) + 'px,' + (state.gy - GLOW_SIZE) + 'px) ' +
      'scale(' + (0.6 + 0.4 * f).toFixed(3) + ',' + (0.35 + 0.65 * f).toFixed(3) + ')';

    var ry = inOcean ? Math.min(Math.max(depth, 60), oceanH - 200) : 60;
    ripple.style.left = state.gx + 'px';
    ripple.style.top = ry + 'px';
    ripple.style.opacity = inOcean ? '1' : '0';
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  root.addEventListener('mousemove', function (e) {
    var r = root.getBoundingClientRect();
    state.gx = e.clientX - r.left;
    state.gy = e.clientY - r.top;
    state.h = r.height;
    schedule();
  });

  function onScroll() {
    header.classList.toggle('is-light', (window.scrollY || 0) > HEADER_LIGHT_AT);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  onScroll();
  render();
})();
