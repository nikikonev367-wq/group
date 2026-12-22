/* Спільне для внутрішніх сторінок: шапка, плашка, події аналітики. На головній це робить home.js. */
(function () {
  'use strict';
  var d = document, w = window, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  w.kev = ev;
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) ev(a.getAttribute('data-ev')); });

  var top = $('.top'), rooms = $$('[data-tone]'), lastY = w.pageYOffset, busy = false;
  function head() {
    busy = false;
    var y = Math.max(0, w.pageYOffset), cur = null, i, b;
    if (Math.abs(y - lastY) > 7) { top.classList.toggle('up', y > lastY && y > 90 && !top.contains(d.activeElement)); lastY = y; }
    for (i = 0; i < rooms.length; i++) { b = rooms[i].getBoundingClientRect(); if (b.top <= 34 && b.bottom > 34) cur = rooms[i]; }
    if (cur) {
      var dark = cur.getAttribute('data-tone') === 'dark';
      top.style.setProperty('--tf', dark ? '#fff' : 'var(--ink)');
      var bg = w.getComputedStyle(cur).backgroundColor;
      top.style.setProperty('--tb', bg); top.classList.toggle('on-hot', bg === 'rgb(255, 90, 43)'); top.classList.toggle('on-cob', bg === 'rgb(43, 75, 255)'); /* крапка в імені не зливається з тлом */
    }
  }
  if (top) { head(); w.addEventListener('scroll', function () { if (!busy) { busy = true; w.requestAnimationFrame(head); } }, { passive: true }); w.addEventListener('resize', head); }

  var bar = $('.bar');
  if (bar && 'IntersectionObserver' in w) {
    /* поруч уже є кнопка «написати» → плашка зайва; низ екрана зайнятий інструментом → плашка заважає */
    var on = [], watch = function (list, margin) {
      var io = new IntersectionObserver(function (en) { en.forEach(function (e) { on[list.indexOf(e.target) + (margin ? 100 : 0)] = e.isIntersecting; }); bar.classList.toggle('off', on.some(Boolean)); }, { rootMargin: margin || '0px' });
      list.forEach(function (n) { io.observe(n); });
    };
    watch($$('.ph .btn-hot,#kontakt .acts,.foot-l,[data-res-tg]'));
    watch($$('[data-nobar]'), '-80% 0px 0px 0px');
  }
})();
