/* Перший екран головної: 240 заявок лежать купою біля великої «і», а потім складаються в її крапку. Рушій крапок у dots.js. */
(function () {
  'use strict';
  var d = document, w = window, hero = d.querySelector('[data-hero]');
  if (!hero || !d.documentElement.classList.contains('js') || !w.Dots) return;
  var cv = hero.querySelector('canvas'), stem = hero.querySelector('.stem'), N = 240,
    still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches,
    F = new Dots(cv, N, { still: still, radius: 70, push: 2200, no3d: true }), HOT = Dots.rgb('#FF5A2B'), order = Dots.shuffle(N, 7), g;

  function measure() {
    var a = stem.getBoundingClientRect(), b = cv.getBoundingClientRect();
    g = { x: a.left - b.left + a.width / 2, top: a.top - b.top, w: a.width, h: a.height };
    g.R = g.w * .64; g.y = g.top - g.w * .26 - g.R; g.r = g.R * .0585;
  }
  /* купа на підлозі праворуч і ліворуч від ніжки */
  function heap(now) {
    var half = Math.min(g.w * 1.5, F.W - g.x - 6), W = half * 2, h = Dots.heap(N, W, F.H, g.r * 1.06, function (q) {
      var s = q() < .5 ? -1 : 1; return half + s * (g.w / 2 + g.r + (half - g.w / 2) * q() * .92);
    }, 5);
    F.place(function (i, o) { o.x = g.x - half + h[i][0]; o.y = now ? h[i][1] : -20 - (i % 12) * 9; o.r = g.r; o.c = HOT; });
    if (!now) F.set(function (i, o) { o.x = g.x - half + h[i][0]; o.y = h[i][1]; o.r = g.r; o.c = HOT; o.fall = 1; o.wait = i / N * .55; });
  }
  function dot(now) {
    F.set(function (i, o) { var p = Dots.disc(order[i], N, g.R); o.x = g.x + p[0]; o.y = g.y + p[1]; o.r = g.r; o.c = HOT; o.wait = order[i] / N * .5; }, now);
  }

  measure();
  var done = still || w.pageYOffset > 200;
  if (done) dot(true); else { heap(); setTimeout(function () { done = true; dot(); }, 1700); }
  F.watch(hero); F.hover(hero);
  var tm;
  w.addEventListener('resize', function () { clearTimeout(tm); tm = setTimeout(function () { F.size(); measure(); if (done) dot(true); }, 120); });
  /* шрифт міг прийти пізніше й посунути висоту екрана */
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { var y = g.y; F.size(); measure(); if (done && Math.abs(y - g.y) > 1) dot(true); });
})();
