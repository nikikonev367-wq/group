/* Діагностика: на що йдуть кожні 100 гривень першої покупки і чи окупає вона залучення клієнта. */
(function () {
  'use strict';
  var d = document, w = window, app = d.querySelector('[data-diag]');
  if (!app) return;
  var still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  function num(v) { v = String(v == null ? '' : v).replace(/[^\d.,]/g, '').replace(',', '.'); if (v === '') return null; var n = parseFloat(v); return isFinite(n) ? n : null; }
  function fmt(n, dec) { if (n == null || !isFinite(n)) return '—'; var neg = n < 0, s = Math.abs(n).toFixed(dec || 0).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); return (neg ? '−' : '') + s.join(','); }
  function grn(n) { return n == null || !isFinite(n) ? '—' : fmt(n) + '\u00a0грн'; }
  function months(n) { var a = n % 10, b = n % 100; return n + '\u00a0' + (a === 1 && b !== 11 ? 'місяць' : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 'місяці' : 'місяців'); }
  function pct(n) { return n == null || !isFinite(n) ? '—' : fmt(n * 100, 1).replace(/,0$/, '') + '%'; }

  var f = $('form', app), KEY = 'diag_v2', K = ['leads', 'sales', 'rev', 'vc', 'acq'], two = false, mine = false, out = $('.dg-out', app), live = $('.live', app), summary = '';
  var DEMO = { a_leads: '1 000', a_sales: '120', a_rev: '3 000 000', a_vc: '1 800 000', a_acq: '900 000', b_leads: '1 600', b_sales: '144', b_rev: '3 600 000', b_vc: '2 160 000', b_acq: '1 800 000', rep: '900' };
  function read(p) { var o = {}; K.forEach(function (k) { o[k] = num(f.elements[p + k].value); }); return o; }
  function calc(o) {
    if (!o.sales || !o.rev || o.vc == null || o.acq == null) return null;
    var m = o.rev - o.vc;
    return { o: o, conv: o.leads ? o.sales / o.leads : null, check: o.rev / o.sales, mps: m / o.sales, cac: o.acq / o.sales, net: (m - o.acq) / o.sales, margin: m, total: m - o.acq, pv: o.vc / o.rev * 100, pa: o.acq / o.rev * 100 };
  }

  /* 100 крапок = 100 гривень першої покупки; якщо витрати більші, решта сидить поза квадратом */
  var cv = $('canvas', app), N = 240, F = new Dots(cv, N, { still: still, radius: 44, push: 1800 }), SUN = Dots.rgb('#FFD93B'), HOT = Dots.rgb('#FF5A2B'), SKY = Dots.rgb('#6E86FF'), FOG = Dots.rgb('#A6ABCB'), DIM = Dots.rgb('#3A3D6B');
  function plot(r, now) {
    var W = F.W, H = F.H, g = Math.min(W / 15.6, H / 10), x0 = Math.max(0, (W - g * 15.6) / 2), v = 0, a = 0, over = 0;
    if (r) { v = Math.min(200, Math.round(r.pv)); a = Math.min(200, Math.round(r.pa)); over = Math.min(50, Math.max(0, v + a - 100)); }
    F.set(function (i, o) {
      var inn = i < 100, s = inn ? i : i - 100, cost = v + a;
      if (inn) { o.x = x0 + (Math.floor(s / 10) + .5) * g; o.y = H - (s % 10 + .5) * g - (H - g * 10) / 2; o.r = g * .4; o.c = !r ? DIM : s < v ? FOG : s < cost ? SKY : SUN; o.wait = s / 160; }
      else { o.x = x0 + g * 10.6 + (Math.floor(s / 10) + .5) * g; o.y = H - (s % 10 + .5) * g - (H - g * 10) / 2; o.r = s < over ? g * .4 : 0; o.c = HOT; o.a = s < over ? 1 : 0; o.wait = .6 + s / 90; }
    }, now);
  }

  function row(l, a, b, sum) { return '<tr' + (sum ? ' class="sum"' : '') + '><th scope="row">' + l + '</th>' + (two ? '<td>' + a + '</td>' : '') + '<td>' + b + '</td></tr>'; }
  function neg(n, s) { return n < 0 ? '<span class="neg">' + s + '</span>' : s; }
  function render(user) {
    var A = two ? calc(read('a_')) : null, Z = calc(read('b_'));
    if (!Z) { out.hidden = live.hidden = true; plot(null, !user); if (user) $('.dg-msg', app).textContent = 'Потрібні щонайменше чотири числа: покупки, виручка, змінні витрати й витрати на залучення.'; return; }
    $('.dg-msg', app).textContent = '';
    var ok = Z.net >= 0, left = 100 - Z.pv - Z.pa, rep = num(f.elements.rep.value), h = $('.dg-h', app), p = $('.dg-p', app), n = $('.dg-n', app);
    n.textContent = (Z.net >= 0 ? '+' : '') + grn(Z.net); n.classList.toggle('bad', !ok);
    h.textContent = ok ? 'лишається з кожного нового клієнта' : 'коштує вам кожен новий клієнт';
    if (!ok) n.textContent = grn(-Z.net);
    p.innerHTML = 'З кожних 100 грн першої покупки ' + fmt(Z.pv) + ' ідуть на змінні витрати, ' + fmt(Z.pa) + ' на залучення' + (left >= 0 ? ', лишається <b>' + fmt(left) + '</b>.' : '. Бракує <b>' + fmt(-left) + '</b>, їх ви докладаєте зі своїх.');
    var t = '';
    if (!ok) {
      var cut = 1 - Z.mps / Z.cac, up = (Z.o.vc + Z.o.acq) / Z.o.rev - 1, ways = [];
      if (Z.mps > 0) ways.push('знизити вартість клієнта з ' + grn(Z.cac) + ' до ' + grn(Z.mps) + ', тобто на ' + pct(cut));
      ways.push('підняти чек на ' + pct(up) + ', якщо клієнти не розбіжаться');
      if (rep) ways.push('дочекатися повторних покупок: за ' + grn(rep) + ' маржі на місяць клієнт окупиться за ' + months(Math.ceil(-Z.net / rep)));
      t = '<b>Щоб вийти в нуль, досить одного з трьох:</b> ' + ways.join('; ') + '.';
      if (!rep) t = t.replace('одного з трьох', 'одного') + ' Впишіть маржу з повторних покупок, і побачите строк окупності.';
    } else t = '<b>Запас:</b> вартість клієнта може вирости ще на ' + pct(Z.mps / Z.cac - 1) + ', перш ніж перша покупка перестане її окупати.';
    $('.dg-t', app).innerHTML = t;
    $('.dg-tbl', app).innerHTML = '<table class="tbl"><thead><tr><th scope="col">Показник</th>' + (two ? '<th scope="col">Було</th><th scope="col">Стало</th>' : '<th scope="col">Період</th>') + '</tr></thead><tbody>' +
      row('Конверсія в покупку', A ? pct(A.conv) : '—', pct(Z.conv)) + row('Середній чек', A ? grn(A.check) : '—', grn(Z.check)) + row('Лишається з покупки після змінних витрат', A ? grn(A.mps) : '—', grn(Z.mps)) +
      row('Залучення одного клієнта', A ? grn(A.cac) : '—', grn(Z.cac)) + row('Після залучення', A ? neg(A.net, grn(A.net)) : '—', neg(Z.net, grn(Z.net)), 1) + row('Разом за період', A ? neg(A.total, grn(A.total)) : '—', neg(Z.total, grn(Z.total)), 1) + '</tbody></table>';
    var ck = [];
    if (A) {
      var ds = Z.o.sales - A.o.sales, dm = Z.margin - A.margin, da = Z.o.acq - A.o.acq;
      if (ds > 0 && da > 0) { var df = dm - da; ck.push('Додаткові ' + fmt(ds) + ' покупок принесли ' + grn(dm) + ' після змінних витрат і коштували ' + grn(da) + ' на залучення. Різниця: <b>' + neg(df, grn(df)) + '</b>, або ' + grn(df / ds) + ' на кожного.'); if (df < 0) ck.push('Приріст бюджету не окупився першими покупками. Перевірте менший бюджет на окремій аудиторії.'); }
      if (A.conv != null && Z.conv != null && Z.conv < A.conv * .97) ck.push(ds > 0 ? 'Конверсія знизилася, а покупок побільшало. Порівняйте склад заявок: можливо, зросла частка холодних.' : 'Конверсія й покупки знизилися разом. Порівняйте канали й менеджерів за обидва періоди.');
      if (Z.cac > A.cac * 1.1) ck.push('Клієнт подорожчав на ' + fmt((Z.cac / A.cac - 1) * 100) + '%. Знайдіть, який канал дав приріст витрат.');
      if (Z.mps < A.mps * .95) ck.push('З покупки лишається менше, ніж раніше. Перевірте знижки й змінні витрати.');
    }
    ck.push('Чи всі змінні витрати враховано: собівартість, доставку, комісії, повернення.');
    if (!ok && !rep) ck.push('Чи купують клієнти вдруге і за який час це покриває ' + grn(-Z.net) + '.');
    $('.dg-ck', app).innerHTML = ck.map(function (c) { return '<li>' + c + '</li>'; }).join('');
    summary = 'Добрий день, Нікіто! Порахував у діагностиці: покупок ' + fmt(Z.o.sales) + ', з покупки лишається ' + grn(Z.mps) + ', залучення клієнта ' + grn(Z.cac) + ', після залучення ' + grn(Z.net) + '. Хочу розібрати.';
    $('[data-res-tg]', app).href = 'https://t.me/konevkonev?text=' + encodeURIComponent(summary.replace(/\u00a0/g, ' '));
    live.innerHTML = '<b>' + (ok ? '+' + grn(Z.net) : '−' + grn(-Z.net)) + '</b> з нового клієнта';
    out.hidden = live.hidden = false; plot(Z, false);
    if (user) ev(ok ? 'diag_result_ok' : 'diag_result_loss');
  }
  /* підпис над формою: приклад чи власні цифри */
  function cap() {
    $('.dg-cap', app).textContent = mine ? 'Ваші цифри' : 'Приклад: онлайн-школа';
    $('.dg-sub', app).textContent = mine ? 'Лишаються у вашому браузері.' : 'Впишіть поверх свої цифри за один місяць.';
    $('[data-example]', app).hidden = !mine;
  }
  function save() { try { var o = { two: two }; [].forEach.call(f.elements, function (e) { if (e.name) o[e.name] = e.value; }); localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } }
  function setTwo(v) { two = v; app.classList.toggle('two-on', v); $('[data-two]', app).setAttribute('aria-pressed', v ? 'true' : 'false'); }
  function put(o) { Object.keys(o).forEach(function (k) { if (f.elements[k]) f.elements[k].value = o[k]; }); }
  function demo() { put(DEMO); mine = false; cap(); }
  try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.b_sales) { put(o); setTwo(!!o.two); mine = true; } } catch (e) { }
  if (mine) cap(); else demo();
  /* перше власне число прибирає весь приклад, щоб чужі цифри не змішалися з вашими */
  f.addEventListener('focusin', function (e) { if (e.target.name && !mine) e.target.select(); });
  f.addEventListener('input', function (e) {
    var t = e.target; if (!t.name) return;
    var v = t.value.replace(/[^\d]/g, '').slice(0, 11), typed = v ? fmt(+v) : '';
    if (!mine) { f.reset(); mine = true; cap(); ev('diag_own'); }
    t.value = typed; save(); render(false);
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (mine) save(); render(true);
    if (!out.hidden && out.getBoundingClientRect().top > w.innerHeight * .6) $('.mod-v', app).scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  });
  $('[data-two]', app).addEventListener('click', function () { setTwo(!two); if (mine) save(); render(false); ev('diag_two'); });
  $('[data-example]', app).addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) { } demo(); render(true); ev('diag_example'); });
  $('[data-clear]', app).addEventListener('click', function () { f.reset(); mine = true; cap(); try { localStorage.removeItem(KEY); } catch (e) { } render(false); f.elements.b_sales.focus(); });
  $('[data-copy]', app).addEventListener('click', function () { var b = this; try { navigator.clipboard.writeText(summary.replace(/\u00a0/g, ' ')).then(function () { b.textContent = 'Скопійовано'; setTimeout(function () { b.textContent = 'Скопіювати текст'; }, 1800); }); } catch (e) { } });
  F.watch(cv); F.hover($('.mod-v', app)); render(false);
  function fit() { if (F.size()) plot(calc(read('b_')), true); }
  if (w.ResizeObserver) new ResizeObserver(function () { w.requestAnimationFrame(fit); }).observe(cv); else w.addEventListener('resize', function () { setTimeout(fit, 150); });
  w.__diag = { calc: calc };
})();
