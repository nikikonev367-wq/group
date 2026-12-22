/* Ціна одного відсотка: воронка по кроках, ефект кожного кроку в гривнях, сценарій і посилання з цифрами. */
(function () {
  'use strict';
  var d = document, w = window, app = d.querySelector('[data-funnel]');
  if (!app) return;
  var still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
  function money(n) { var a = Math.abs(n), s = n < 0 ? '−' : ''; return s + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e8 ? 0 : 2).replace('.', ',').replace(/,?0+$/, '') + '\u00a0млн\u00a0грн' : fmt(a >= 1e5 ? Math.round(a / 1e3) * 1e3 : a) + '\u00a0грн'); }
  function num(v) { var x = parseFloat(String(v).replace(/[^\d.,]/g, '').replace(',', '.')); return isFinite(x) ? x : 0; }
  function p1(x) { return x.toFixed(1).replace('.', ',').replace(',0', ''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var SETS = {
    school: { n: 2000, c: 25000, s: [['Поговорили', 60, 5], ['Записалися на урок', 50, 5], ['Прийшли на урок', 55, 5], ['Оплатили', 40, 5]] },
    b2b: { n: 300, c: 90000, s: [['Кваліфікували', 45, 5], ['Провели зустріч', 60, 5], ['Надіслали пропозицію', 70, 0], ['Підписали договір', 25, 3]] },
    shop: { n: 40000, c: 1400, s: [['Додали в кошик', 8, 1], ['Почали оформлення', 55, 5], ['Оплатили', 62, 3]] },
    clinic: { n: 900, c: 3200, s: [['Додзвонилися', 75, 5], ['Записалися на візит', 58, 5], ['Прийшли', 70, 5], ['Продовжили лікування', 45, 5]] }
  };
  var st = null, sel = -1;

  function load() {
    var q = new URLSearchParams(w.location.search), s = q.get('s');
    st = JSON.parse(JSON.stringify(SETS.school));
    if (s) { var a = s.split('|').map(function (x) { var y = x.split('~'); return [y[0].slice(0, 40), Math.max(.1, Math.min(100, num(y[1]))), Math.max(0, Math.min(99, num(y[2]))), y[3] === 'x' ? 1 : 0]; }).filter(function (x) { return x[0]; }); if (a.length) st.s = a.slice(0, 8); }
    if (num(q.get('n'))) st.n = Math.min(1e7, num(q.get('n')));
    if (num(q.get('c'))) st.c = Math.min(1e8, num(q.get('c')));
  }
  function url() { return 'https://koniev.com.ua/voronka/?n=' + st.n + '&c=' + st.c + '&s=' + encodeURIComponent(st.s.map(function (x) { return x[0].replace(/[~|]/g, ' ') + '~' + x[1] + '~' + x[2] + (x[3] ? '~x' : ''); }).join('|')); }

  function calc() {
    var t = 1, g = 1, r = { rows: [] }, year = st.n * st.c * 12, logs = 0;
    st.s.forEach(function (x) { t *= x[1] / 100; });
    st.s.forEach(function (x) { var to = x[3] ? 100 : Math.min(100, x[1] + x[2]), k = to / x[1]; g *= k; logs += Math.log(k); r.rows.push({ one: year * t / x[1] * Math.min(1, 100 - x[1]), k: k, alone: year * t * (k - 1), to: to }); });
    r.total = t; r.pays = st.n * t; r.month = r.pays * st.c; r.gain = year * t * (g - 1); r.after = t * g;
    r.rows.forEach(function (x) { x.share = logs > 0 ? Math.log(x.k) / logs * r.gain : 0; });
    return r;
  }

  /* ---------- крапки: де люди виходять із воронки ---------- */
  var cv = $('canvas', app), N = 1000, F = new Dots(cv, N, { still: still, radius: 54, push: 2200 }), SUN = Dots.rgb('#FFD93B'), HOT = Dots.rgb('#FF5A2B'), FOG = Dots.rgb('#6F75AB'), labels = $('.fn-lab', app);
  function plot(r, now) {
    var k = st.s.length, cols = k + 1, W = F.W, H = F.H, left = N, out = [], i, j, big = 0, mxI = 0;
    st.s.forEach(function (x, q) { var stay = Math.round(left * x[1] / 100); out.push(left - stay); left = stay; });
    out.push(left);
    out.forEach(function (x, q) { if (q < k && r.rows[q].one > r.rows[mxI].one) mxI = q; big = Math.max(big, x); });
    var gap = W < 520 ? 8 : 18, cw = (W - gap * (cols - 1)) / cols, foot = 6, per = Math.max(3, Math.floor(Math.sqrt(big * cw / (H - foot - 34)))), g = Math.min(cw / per, (H - foot - 34) / Math.ceil(big / per)), id = 0, map = new Array(N);
    for (i = 0; i < cols; i++) for (j = 0; j < out[i]; j++) map[id++] = [i, j];
    F.set(function (z, o) {
      var m = map[z] || [k, 0], paid = m[0] === k, x0 = m[0] * (cw + gap) + (cw - per * g) / 2;
      o.x = x0 + (m[1] % per + .5) * g; o.y = H - foot - (Math.floor(m[1] / per) + .5) * g; o.r = g * .41; o.c = paid ? SUN : m[0] === (sel >= 0 ? sel : mxI) ? HOT : FOG; o.wait = m[0] * .05 + (m[1] % 40) / 300;
    }, now);
    labels.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))'; labels.style.columnGap = gap + 'px';
    labels.innerHTML = out.map(function (x, q) { return '<li><b>' + fmt(st.n * x / N) + '</b>' + (q === k ? 'купили' : 'крок ' + (q + 1)) + '</li>'; }).join('');
  }

  /* ---------- рядки ---------- */
  var list = $('.fn-list', app);
  function rows() {
    list.innerHTML = st.s.map(function (x, i) {
      return '<li class="fr" data-i="' + i + '"><div class="fr-h"><span class="fr-n">' + (i + 1) + '</span><input class="fr-name" value="' + esc(x[0]) + '" maxlength="40" aria-label="Назва кроку ' + (i + 1) + '"><button class="fr-x" type="button" aria-label="Прибрати крок ' + (i + 1) + ' із таблиці">×</button></div>' +
        '<div class="fr-b"><label class="rng"><span class="rng-t"><span>Конверсія кроку</span><output></output></span><input type="range" min="1" max="100" step="1" data-k="1" value="' + Math.round(x[1]) + '"></label>' +
        '<label class="rng"><span class="rng-t"><span>Реально підняти на</span><output></output></span><input type="range" min="0" max="30" step="1" data-k="2" value="' + x[2] + '"' + (x[3] ? ' disabled' : '') + '></label></div>' +
        '<label class="fr-c"><input type="checkbox"' + (x[3] ? ' checked' : '') + '><span>А&nbsp;якщо прибрати цей крок зовсім?</span></label>' +
        '<p class="fr-o"></p></li>';
    }).join('');
    paint(true);
  }
  function paint(now) {
    var r = calc(), best = 0, i, top = r.rows.slice().sort(function (a, b) { return b.alone - a.alone; })[0];
    r.rows.forEach(function (x, q) { if (x.one > r.rows[best].one) best = q; });
    $$('.fr', list).forEach(function (li, q) {
      var x = st.s[q], y = r.rows[q], o = $$('output', li), ins = $$('input[type=range]', li);
      o[0].textContent = p1(x[1]) + '%'; o[1].textContent = x[3] ? 'до 100%' : '+' + x[2] + ' п. п.';
      ins.forEach(function (e) { e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); });
      li.classList.toggle('best', y === top && y.alone > 0);
      $('.fr-o', li).innerHTML = '<span>+1 пункт дає <b>' + money(y.one) + '</b> на рік</span>' + (y.alone > 0 ? '<span>Ваш план: <b>+' + money(y.alone) + '</b></span>' : '');
    });
    $('[data-f=total]', app).textContent = p1(r.total * 100) + '%'; $('[data-f=pays]', app).textContent = fmt(r.pays); $('[data-f=month]', app).textContent = money(r.month);
    $('[data-f=gain]', app).textContent = (r.gain > 0 ? '+' : '') + money(r.gain);
    $('[data-f=live]', app).innerHTML = r.gain > 0 ? '<b>+' + money(r.gain) + '</b> на рік: ' + p1(r.total * 100) + '% → ' + p1(r.after * 100) + '%' : 'Наскрізна конверсія <b>' + p1(r.total * 100) + '%</b>';
    var tn = st.s[r.rows.indexOf(top)];
    $('[data-f=verdict]', app).innerHTML = r.gain > 0 ? 'Наскрізна конверсія зросте з ' + p1(r.total * 100) + '% до ' + p1(r.after * 100) + '%. Почніть із кроку <b>«' + esc(tn[0]) + '»</b>: сам він дає ' + money(top.alone) + ' на рік' + (r.gain > 0 && r.rows.length > 1 ? ', це найбільше з усього плану.' : '.') : 'Поставте біля кроків, на скільки пунктів їх реально підняти. Тут з’явиться сума за рік.';
    $('[data-f=note]', app).hidden = !st.s.some(function (x) { return x[3]; });
    var txt = 'Добрий день, Нікіто! Розклав воронку: ' + fmt(st.n).replace(/\u00a0/g, ' ') + ' заявок на місяць, наскрізна ' + p1(r.total * 100) + '%. План дає ' + money(r.gain).replace(/\u00a0/g, ' ') + ' на рік. Хочу перевірити, чи це реально. ' + url();
    $('[data-f=tg]', app).href = 'https://t.me/konevkonev?text=' + encodeURIComponent(txt);
    plot(r, now); F.wake();
  }

  function sync() { $('[name=n]', app).value = fmt(st.n); $('[name=c]', app).value = fmt(st.c); rows(); }
  app.addEventListener('input', function (e) {
    var t = e.target, li = t.closest('.fr');
    if (li) {
      var x = st.s[+li.getAttribute('data-i')];
      if (t.type === 'range') { x[+t.getAttribute('data-k')] = +t.value; sel = -1; }
      else if (t.type === 'checkbox') { x[3] = t.checked ? 1 : 0; $$('input[type=range]', li)[1].disabled = t.checked; ev('funnel_cut'); }
      else x[0] = t.value;
    } else if (t.name === 'n' || t.name === 'c') { var v = t.value.replace(/\D/g, '').slice(0, 9); t.value = v ? fmt(+v) : ''; st[t.name] = +v || 0; }
    else return;
    paint(false);
  });
  app.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fr-x')) { if (st.s.length > 1) { st.s.splice(+b.closest('.fr').getAttribute('data-i'), 1); rows(); ev('funnel_remove'); } }
    else if (b.hasAttribute('data-add')) { if (st.s.length < 8) { st.s.push(['Новий крок', 60, 0, 0]); rows(); var a = $$('.fr-name', list).pop(); a.focus(); a.select(); ev('funnel_add'); } }
    else if (b.hasAttribute('data-set')) { st = JSON.parse(JSON.stringify(SETS[b.getAttribute('data-set')])); $$('[data-set]', app).forEach(function (z) { z.setAttribute('aria-pressed', z === b ? 'true' : 'false'); }); sync(); ev('funnel_set_' + b.getAttribute('data-set')); }
    else if (b.hasAttribute('data-copy')) { try { navigator.clipboard.writeText(url()).then(function () { b.textContent = 'Посилання скопійовано'; setTimeout(function () { b.textContent = 'Скопіювати посилання з цифрами'; }, 2000); }); } catch (x) { } ev('funnel_copy'); }
  });
  load(); sync(); F.watch(cv); F.hover($('.fn-v', app));
  function fit() { if (F.size()) plot(calc(), true); }
  if (w.ResizeObserver) new ResizeObserver(fit).observe(cv); else w.addEventListener('resize', function () { setTimeout(fit, 150); });
  w.__funnel = { calc: calc, set: function (s) { st = s; sync(); } };
})();
