/* Спільне для всіх сторінок консалтингу: події аналітики, шапка, крапки над «і» у заголовках. */
(function () {
  'use strict';
  var d = document, w = window, all = function (s) { return [].slice.call(d.querySelectorAll(s)); };

  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  w.kev = ev;
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) ev(a.getAttribute('data-ev')); });

  /* Шапка бере колір першого екрана, а нижче стає білою з лінією */
  var top = d.querySelector('.top'), hero = d.querySelector('[data-hero]');
  function head() { top.classList.toggle('white', hero ? hero.getBoundingClientRect().bottom < top.offsetHeight + 6 : w.pageYOffset > 8); }
  if (top) { head(); w.addEventListener('scroll', head, { passive: true }); w.addEventListener('resize', head); }

  var tape = d.querySelector('.tape');
  if (tape) tape.addEventListener('click', function () { tape.classList.toggle('hold'); });

  /* Крапка падає на своє місце, коли заголовок з'являється на екрані */
  var drops = all('.drop');
  if (!('IntersectionObserver' in w)) drops.forEach(function (n) { n.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .5 });
    drops.forEach(function (n) { io.observe(n); });
  }
})();
