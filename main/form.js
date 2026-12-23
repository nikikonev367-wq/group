/* Анкета групи відкривається поверх сторінки. Якщо віджет не завантажився або мовчить, посилання веде на анкету напряму.
   Відповідей сторінка не читає: лише рахує, скільки разів анкету відкрили й надіслали. */
(function () {
  'use strict';
  var w = window, d = document, FORM = 'zE7A2g', asked = false, open = false;
  function ev(n) { if (w.kev) w.kev(n); }
  function load() { if (asked) return; asked = true; var s = d.createElement('script'); s.src = 'https://tally.so/widgets/embed.js'; s.async = true; d.head.appendChild(s); }
  ['pointerdown', 'touchstart', 'keydown', 'scroll'].forEach(function (t) { w.addEventListener(t, load, { passive: true }); });
  setTimeout(load, 3500);

  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[data-form]') : null, T = w.Tally;
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !T || !T.openPopup) return;
    if (open) { e.preventDefault(); return; }
    var hidden = {}, shown = false, timer;
    try { var page = new URLSearchParams(location.search); new URL(a.href).searchParams.forEach(function (v, k) { if (!page.has(k)) hidden[k] = v; }); } catch (x) { }
    function free() { open = false; clearTimeout(timer); }
    try {
      T.openPopup(FORM, { layout: 'modal', width: 560, overlay: true, hiddenFields: hidden, onOpen: function () { shown = true; clearTimeout(timer); ev('form_open'); }, onClose: free, onSubmit: function () { ev('form_submit'); } });
    } catch (x) { return; }
    e.preventDefault(); open = true;
    timer = setTimeout(function () { if (shown) return; try { T.closePopup(FORM); } catch (x) { } free(); location.href = a.href; }, 8000);
  });
})();
