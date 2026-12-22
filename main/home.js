/* Головна: сцени з крапками, вибір ситуації, чернетка повідомлення. Рушій крапок лежить у dots.js. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement, rich = root.classList.contains('js'); /* старий браузер без svh отримує сторінку без сцен */
  var still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  w.kev = ev;
  d.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-ev]'); if (a) ev(a.getAttribute('data-ev')); });

  var INK = Dots.rgb('#14152B'), NEU = Dots.rgb('#7E84B4'), SUN = Dots.rgb('#FFD93B'), HOT = Dots.rgb('#FF5A2B'), COLD = Dots.rgb('#5B78FF'),
    MIST = Dots.rgb('#E9EDF6'), WHITE = [1, 1, 1], COB = Dots.rgb('#2B4BFF');

  /* ---------- шапка: під рядком-стрічкою, ховається вниз, повертається вгору, бере колір кімнати ---------- */
  var top = $('.top'), tape = $('.tape'), rooms = $$('[data-tone]'), lastY = w.pageYOffset;
  function head() {
    var y = Math.max(0, w.pageYOffset), th = tape ? tape.offsetHeight : 0, mid = 34, cur = null, i, b;
    if (!top) return;
    top.style.top = Math.max(0, th - y) + 'px';
    if (Math.abs(y - lastY) > 7) { top.classList.toggle('up', y > lastY && y > 90 && !top.contains(d.activeElement)); lastY = y; }
    for (i = 0; i < rooms.length; i++) { b = rooms[i].getBoundingClientRect(); if (b.top <= mid && b.bottom > mid) cur = rooms[i]; }
    if (cur) {
      var st = $('[data-stage]'), inAct = cur.classList.contains('act'), dark = inAct ? st.classList.contains('dark') && !act_gone() : cur.getAttribute('data-tone') === 'dark';
      top.style.setProperty('--tf', dark ? '#fff' : 'var(--ink)');
      var bg = inAct ? 'transparent' : w.getComputedStyle(cur).backgroundColor;
      top.style.setProperty('--tb', bg); top.classList.toggle('on-hot', bg === 'rgb(255, 90, 43)'); top.classList.toggle('on-cob', bg === 'rgb(43, 75, 255)'); /* крапка в імені не зливається з тлом */
      top.classList.toggle('on-dark', dark);
    }
  }
  function act_gone() { var a = $('.act'); return a && a.classList.contains('done'); }

  /* =====================================================================
     Перша дія. 1 600 крапок = 1 600 заявок другого місяця.
       0…499      теплі, з них 0…99 купили
       500…999    холодні першого місяця, з них 500…519 купили
       1000…1599  нові холодні; 1576…1599 купили
       1000…1029  у сцені з грошима стають 30 монетами рекламного бюджету
     ===================================================================== */
  var act = $('.act'), stage = $('[data-stage]');
  if (act && stage && rich) {
    var N = 1600, cv = $('[data-field]'), plot = $('[data-plot]'), caps = $$('.cap', stage), dotsUI = $$('.prog i', stage), bloom = $('.bloom', stage),
      tags = {}, F = new Dots(cv, N, { reveal: true, still: still, radius: w.innerWidth < 860 ? 58 : 105, push: w.innerWidth < 860 ? 2300 : 3600 }), step = -1, fired = '', heap = null, rainy = !still;
    $$('[data-tag]', stage).forEach(function (t) { tags[t.getAttribute('data-tag')] = t; });
    var isWarm = function (i) { return i < 500; }, sold = function (i) { return i < 100 || (i >= 500 && i < 520) || i >= 1576; };
    var mixA = Dots.shuffle(1000, 21), mixB = Dots.shuffle(600, 22, 1000), slotOf = new Uint16Array(N), hp = Dots.shuffle(N, 23);
    mixA.forEach(function (id, s) { slotOf[id] = s; }); mixB.forEach(function (id, s) { slotOf[id] = s + 1000; });
    var truth = function (i) { return sold(i) ? SUN : isWarm(i) ? HOT : COLD; };

    var box = function () { var a = plot.getBoundingClientRect(), b = cv.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };

    /* Силует купи: частка висоти екрана для кожної точки по ширині. Під текстом і кнопками лишається чисте місце. */
    var makeHeap = function () {
      var W = F.W, H = F.H, small = W < 860, bins = 72, h = [], sum = 0, i, t, cdf = [], acc = 0, cta = $('.hero .acts', stage), cr = cta.getBoundingClientRect(), last = cta.lastElementChild.getBoundingClientRect(),
        room = (H - cr.bottom + cv.getBoundingClientRect().top) / H, bump = W > 600 ? 0 : Math.min(.085, cr.height * .82 / H);
      for (i = 0; i < bins; i++) {
        t = (i + .5) / bins;
        h[i] = small
          ? Math.max(.03, room - .012 + (t > .5 ? bump * Math.exp(-Math.pow((t - .86) / .2, 2)) : -.035 * Math.exp(-Math.pow((t - .12) / .3, 2))))
          : .012 + .40 * Math.exp(-Math.pow((t - .87) / .2, 2)) + .10 * Math.exp(-Math.pow((t - .62) / .1, 2));
        if (!small && t * W < last.right + 22) h[i] = Math.min(h[i], Math.max(.006, room * .5));
        sum += h[i];
      }
      for (i = 0; i < bins; i++) { acc += h[i] / sum; cdf[i] = acc; }
      var area = sum / bins * W * H, r = Math.max(small ? 1.45 : 2.3, Math.sqrt(area * .84 / (N * Math.PI)));
      heap = Dots.heap(N, W, H, r, function (q) { var u = q(), k = 0; while (k < bins - 1 && cdf[k] < u) k++; return (k + q()) / bins * W; }, 5);
      heap.r = r * .93;
    };

    var tagAt = function (k, x, y) { var t = tags[k]; t.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; };

    var show = {
      0: function (first) {
        makeHeap();
        if (first && rainy) {
          F.place(function (i, o) { o.x = heap[i][0]; o.y = -30 - (i % 9) * 8; o.r = heap.r; o.c = INK; });
          F.set(function (i, o) { o.x = heap[i][0]; o.y = heap[i][1]; o.r = heap.r; o.c = INK; o.alt = truth(hp[i]); o.fall = 1; o.wait = i / N * 1.15; });
        } else F.set(function (i, o) { o.x = heap[i][0]; o.y = heap[i][1]; o.r = heap.r; o.c = INK; o.alt = truth(hp[i]); o.wait = (i % 90) / 260; });
      },
      1: function () {
        var b = box(), f = Dots.fit(N, b.w, b.h);
        F.set(function (i, o) {
          var s = slotOf[i], on = i < 1000;
          o.x = b.x + f.x + (s % f.c + .5) * f.g; o.y = b.y + b.h - (Math.floor(s / f.c) + .5) * f.g;
          o.r = on ? f.g * (sold(i) ? .46 : .38) : 0; o.a = on ? 1 : 0; o.c = sold(i) ? SUN : NEU; if (!on) { o.y = F.H + 40; }
          o.wait = (s % 97) / 240;
        });
      },
      2: function () {
        var b = box(), f = Dots.fit(N, b.w, b.h);
        F.set(function (i, o) {
          var s = slotOf[i];
          o.x = b.x + f.x + (s % f.c + .5) * f.g; o.y = b.y + b.h - (Math.floor(s / f.c) + .5) * f.g;
          o.r = f.g * (sold(i) ? .46 : .38); o.c = sold(i) ? SUN : NEU; o.wait = s < 1000 ? 0 : (s - 1000) / 900;
        });
      },
      3: function () {
        show[2]();
        if (!still) F.noise = Math.min(4.5, F.W / 160);
        if (fired) fire(fired, true);
      },
      4: function () {
        var b = box(), gap = Math.max(16, b.w * .06), best = 0, C = 10, c, g, small = F.W < 860, top = small ? 50 : 66;
        for (c = 8; c < 70; c++) { g = Math.min((b.w - gap) / (2 * c), (b.h - top) / Math.ceil(1100 / c)); if (g > best) { best = g; C = c; } }
        g = best;
        var x0 = b.x + (b.w - gap - 2 * C * g) / 2, x1 = x0 + C * g + gap, wS = 0, wN = 100, cS = 0, cN = 44;
        F.set(function (i, o) {
          var warm = isWarm(i), s = warm ? (sold(i) ? wS++ : wN++) : (sold(i) ? cS++ : cN++);
          o.x = (warm ? x0 : x1) + (s % C + .5) * g; o.y = b.y + b.h - (Math.floor(s / C) + .5) * g;
          o.r = g * (sold(i) ? .47 : .4); o.c = truth(i); o.wait = (i % 131) / 300;
        });
        tagAt('warm', x0, b.y + b.h - Math.ceil(500 / C) * g - (small ? 48 : 64));
        tagAt('cold', x1, b.y + b.h - Math.ceil(1100 / C) * g - (small ? 48 : 64));
      },
      5: function () {
        var b = box(), small = F.W < 860, C = small ? 6 : 6, R = 5, top = small ? 4 : 30, g = Math.min(b.w / C, (b.h - top) / R), x0 = b.x + (b.w - C * g) / 2, y0 = b.y + (b.h - R * g + top) / 2, dust = Dots.rng(9);
        F.set(function (i, o) {
          var ad = i >= 1000 && i < 1030, coin = i >= 1576, s = ad ? i - 1000 : i - 1576;
          if (ad || coin) {
            o.x = x0 + (s % C + .5) * g; o.y = y0 + (Math.floor(s / C) + .5) * g;
            o.r = g * (ad ? .45 : .345); o.c = ad ? HOT : SUN; o.wait = ad ? s * .018 : .75 + s * .045;
          } else { o.x = dust() * F.W; o.y = F.H + 20 + dust() * 60; o.r = 1; o.a = 0; o.c = NEU; o.fall = 1; o.wait = dust() * .35; }
        });
      },
      6: function () {
        var R = Math.min(F.W, F.H) * (F.W < 860 ? .17 : .16), b = box(), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        bloom.style.left = cx + 'px'; bloom.style.top = cy + 'px'; bloom._r = R;
        F.set(function (i, o) { var p = Dots.disc(i, N, R); o.x = cx + p[0]; o.y = cy + p[1]; o.r = R * .052; o.c = MIST; o.wait = (i % 77) / 210; });
      }
    };

    var RE = {
      m: 'Разом із ним зникли б і нові 600 заявок. Спершу гляньмо, з чого вони складаються.',
      s: 'Власник хотів зробити те саме. Спершу гляньмо, з чого складаються ці 1 600.',
      n: 'Я теж не поспішав би. Гляньмо, з чого складаються ці 1 600.'
    };
    var fire = function (who, quiet) {
      fired = who; F.noise = 0;
      $$('[data-fire]', stage).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-fire') === who ? 'true' : 'false'); });
      $('.pick-re', stage).textContent = RE[who];
      if (who === 'n' || still) { if (!quiet) show[2](); return; }
      var out = who === 'm' ? function (i) { return i >= 1000; } : sold, H = F.H;
      F.set(function (i, o) {
        var j = i * 4; o.r = F.tr[i] || F.pr[i]; o.c = sold(i) ? SUN : NEU;
        if (out(i)) { o.y = H + 60; o.fall = 1; o.wait = (i % 60) / 200; }
      });
    };
    $$('[data-fire]', stage).forEach(function (b) { b.addEventListener('click', function () { fire(b.getAttribute('data-fire')); ev('story_fire_' + b.getAttribute('data-fire')); }); });

    var go = function (s) {
      if (s === step) return;
      var first = step < 0; step = s;
      F.noise = 0;
      stage.classList.toggle('dark', s > 0);
      caps.forEach(function (c) { c.classList.toggle('on', +c.getAttribute('data-cap') === s); });
      dotsUI.forEach(function (x, i) { x.classList.toggle('on', i === s - 1); });
      tags.warm.classList.toggle('on', s === 4); tags.cold.classList.toggle('on', s === 4);
      F.o.reveal = s === 0;
      show[s](first);
      if (s > 0) ev('story_' + s);
    };

    /* прокрутка веде кроки; останній екран віддано крапці, яка заливає фон наступної кімнати */
    var geo = {}, measure = function () { geo.vh = stage.offsetHeight; geo.top = act.offsetTop; geo.h = act.offsetHeight; };
    var place = function () {
      var y = w.pageYOffset - geo.top, len = (geo.h - geo.vh - geo.vh * 1.02) / 6.35, s = y < len * .35 ? 0 : Math.min(6, Math.floor((y - len * .35) / len) + 1);
      go(Math.max(0, s));
      var t = (y - (geo.h - geo.vh * 2.0)) / (geo.vh * .5); t = t < 0 ? 0 : t > 1 ? 1 : t;
      if (step === 6 && bloom._r) {
        var far = Math.hypot(Math.max(bloom.offsetLeft + 50, F.W - bloom.offsetLeft), Math.max(bloom.offsetTop + 50, F.H - bloom.offsetTop)) + 90, a = bloom._r / 50 * .97, z = t * t * t;
        bloom.style.transform = 'scale(' + (t > 0 ? a + (far / 50 - a) * z : 0) + ')';
      } else bloom.style.transform = 'scale(0)';
      stage.classList.toggle('gone', t > .02);
      act.classList.toggle('done', t >= 1);
    };
    var busy = false, onScroll = function () { if (!busy) { busy = true; w.requestAnimationFrame(function () { busy = false; place(); head(); }); } };
    measure(); place(); head();
    w.addEventListener('scroll', onScroll, { passive: true });
    var rs; w.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { measure(); if (F.size()) { var s = step; F.noise = 0; if (s >= 0) show[s](false); F.wake(); } place(); }, 120); });
    F.watch(stage); F.hover(stage);
    /* щоразу, коли купа лежить без діла, по ній проходить світло і показує, що всередині різні заявки */
    if (!still) { setTimeout(function () { if (step === 0) F.sweep(2.2); }, 3300); setInterval(function () { if (step === 0 && F.on && !F.ptr) F.sweep(2.4); }, 8000); }

    $$('[data-go]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); var len = (geo.h - geo.vh * 2.02) / 6.35; w.scrollTo({ top: geo.top + len * (.35 + .4 + (+a.getAttribute('data-go') - 1)), behavior: still ? 'auto' : 'smooth' }); }); });
    w.__act = { F: F, go: go };
  }

  /* =====================================================================
     Досвід. 1 500 крапок = 1 500 людей; ті самі крапки складають три подвоєння
     (100 + 200 + 400 + 800), дерево метрик і зростання вчетверо (300 → 1 200).
     ===================================================================== */
  function scroller(sec, st, n, go) {
    var geo = {}, busy = false;
    function measure() { geo.vh = st.offsetHeight; geo.top = sec.offsetTop; geo.h = sec.offsetHeight; }
    function place() {
      var len = (geo.h - geo.vh) / n, y = w.pageYOffset - geo.top;
      if (y < -geo.vh * .75) return;
      go(Math.max(1, Math.min(n, Math.floor(y / len + .12) + 1)));
    }
    w.addEventListener('scroll', function () { if (!busy) { busy = true; w.requestAnimationFrame(function () { busy = false; place(); }); } }, { passive: true });
    measure();
    return { measure: measure, place: place };
  }

  var track = $('.track'), ts = $('[data-track]');
  if (track && ts && rich) {
    var M = 1500, tcv = $('[data-people]'), tplot = $('[data-tplot]'), tcaps = $$('.cap', ts), tprog = $$('.prog i', ts), ttags = $('.ttags', ts), T = new Dots(tcv, M, { still: still, radius: w.innerWidth < 860 ? 50 : 90, push: 2600 }), cur = 0;
    var tbox = function () { var a = tplot.getBoundingClientRect(), b = tcv.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
    var DIM = Dots.rgb('#A9B8FF'), tl = {};
    var tag = function (key, text, x, y, big, center) {
      var e = tl[key];
      if (!e) { e = tl[key] = d.createElement('span'); e.textContent = text; if (big) e.className = 'big'; ttags.appendChild(e); }
      e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)' + (center ? ' translate(-50%,0)' : '');
    };
    var tshow = {
      1: function (first) {
        var b = tbox(), f = Dots.fit(M, b.w, b.h);
        if (first && !still) T.place(function (i, o) { o.x = b.x + b.w * ((i * 37 % 100) / 100); o.y = T.H + 30 + (i % 40) * 6; o.r = f.g * .38; o.c = WHITE; });
        T.set(function (i, o) { o.x = b.x + f.x + (i % f.c + .5) * f.g; o.y = b.y + b.h - (Math.floor(i / f.c) + .5) * f.g; o.r = f.g * .38; o.c = WHITE; o.wait = first ? (i < 500 ? i / 700 : .95 + (i - 500) / 1500) : (i % 90) / 300; });
      },
      2: function () {
        var b = tbox(), small = T.W < 860, gap = small ? 12 : 26, foot = small ? 22 : 30, top = small ? 26 : 42, best = 0, C = 6, c, g, x, k, base = [0, 100, 300, 700, 1500], names = ['старт', 'рік 1', 'рік 2', 'рік 3'];
        for (c = 5; c < 60; c++) { g = Math.min((b.w - gap * 3) / (4 * c), (b.h - foot - top) / Math.ceil(800 / c)); if (g > best) { best = g; C = c; } }
        g = best; var x0 = b.x + (b.w - gap * 3 - 4 * C * g) / 2;
        T.set(function (i, o) {
          k = i < 100 ? 0 : i < 300 ? 1 : i < 700 ? 2 : 3; var s = i - base[k];
          o.x = x0 + k * (C * g + gap) + (s % C + .5) * g; o.y = b.y + b.h - foot - (Math.floor(s / C) + .5) * g;
          o.r = g * .4; o.c = k === 3 ? SUN : WHITE; o.wait = k * .16 + (s % 50) / 260;
        });
        for (k = 0; k < 4; k++) {
          x = x0 + k * (C * g + gap) + C * g / 2;
          tag('n' + k, names[k], x, b.y + b.h - foot + 6, false, true);
          if (k) tag('x' + k, '×2', x, b.y + b.h - foot - Math.ceil((base[k + 1] - base[k]) / C) * g - (small ? 24 : 38), true, true);
        }
      },
      3: function () {
        var b = tbox(), small = T.W < 860, leaves = ['Канали', 'Бюджет', 'Дозвон', 'Зустріч', 'Оплата', 'Апсейли', 'Преміум'], mid = [['Заявки', 0, 1], ['Конверсія', 2, 4], ['Чек', 5, 6]], nodes = [], edges = [], u = b.h / 7,
          X = small ? [.13, .47, .74] : [.14, .48, .78], R = [Math.min(u * 1.12, b.w * .12), Math.min(u * .74, b.w * .085), u * .40];
        nodes.push({ x: X[0], y: .5, n: 240, r: R[0], c: WHITE, t: 'Виручка' });
        mid.forEach(function (m) { nodes.push({ x: X[1], y: ((m[1] + m[2]) / 2 + .5) / 7, n: 130, r: R[1], c: WHITE, t: m[0] }); edges.push([0, nodes.length - 1]); });
        leaves.forEach(function (t, k) { nodes.push({ x: X[2], y: (k + .5) / 7, n: 90, r: R[2], c: k > 4 ? SUN : WHITE, t: t, leaf: 1 }); edges.push([k < 2 ? 1 : k < 5 ? 2 : 3, nodes.length - 1]); });
        nodes.forEach(function (q) { q.px = b.x + q.x * b.w; q.py = b.y + q.y * b.h; });
        var at = 0; nodes.forEach(function (q) { q.from = at; at += q.n; });
        T.set(function (i, o) {
          if (i < at) {
            var q = null, z; for (z = 0; z < nodes.length; z++) if (i < nodes[z].from + nodes[z].n) { q = nodes[z]; break; }
            var p = Dots.disc(i - q.from, q.n, q.r); o.x = q.px + p[0]; o.y = q.py + p[1]; o.r = q.r / Math.sqrt(q.n) * .84; o.c = q.c; o.wait = (q.leaf ? .34 : z ? .17 : 0) + (i % 40) / 240;
          } else {
            var e = edges[(i - at) % 10], a = nodes[e[0]], v = nodes[e[1]], m = Math.floor((i - at) / 10), len = Math.hypot(v.px - a.px, v.py - a.py), s0 = a.r + 7, s1 = len - v.r - 7, h = s0 + (s1 - s0) * (m + .5) / 24;
            o.x = a.px + (v.px - a.px) * h / len; o.y = a.py + (v.py - a.py) * h / len; o.r = small ? 1.05 : 1.7; o.c = DIM; o.wait = .3 + m / 60;
          }
        });
        nodes.forEach(function (q, k) { if (q.leaf) tag('t' + k, q.t, q.px + q.r + (small ? 7 : 14), q.py - (small ? 7 : 9)); else tag('t' + k, q.t, q.px, q.py + q.r + (small ? 5 : 10), false, true); });
      },
      4: function () {
        var b = tbox(), small = T.W < 860, foot = small ? 22 : 32, gap = small ? 10 : 20, C = 20, R = 15, g = Math.min((b.w - gap * 2.6) / (3 * C), (b.h - foot - gap) / (2 * R)), x0 = b.x + (b.w - 3 * C * g - gap * 2.6) / 2, y1 = b.y + b.h - foot - (b.h - foot - gap - 2 * R * g) / 2;
        T.set(function (i, o) {
          var q = Math.floor(i / 300), s = i % 300, cx = q === 0 ? x0 : x0 + C * g + gap * 1.6 + (q - 1) % 2 * (C * g + gap), up = q > 2 ? 1 : 0;
          o.x = cx + (s % C + .5) * g; o.y = y1 - up * (R * g + gap) - (Math.floor(s / C) + .5) * g; o.r = g * .4; o.c = q ? SUN : WHITE; o.wait = q * .13 + (s % 60) / 300;
        });
        tag('was', 'було', x0 + C * g / 2, y1 + 8, false, true); tag('now', 'за рік', x0 + 2 * C * g + gap * 2.1, y1 + 8, false, true);
      }
    };
    var TAGS = { 1: /^$/, 2: /^[nx]\d/, 3: /^t\d/, 4: /^(was|now)$/ };
    var tgo = function (s) {
      if (s === cur) return;
      var first = !cur; cur = s; tshow[s](first);
      tcaps.forEach(function (c) { c.classList.toggle('on', +c.getAttribute('data-cap') === s); });
      tprog.forEach(function (x, i) { x.classList.toggle('on', i === s - 1); });
      Object.keys(tl).forEach(function (k) { tl[k].classList.toggle('on', TAGS[s].test(k)); });
      ev('track_' + s);
    };
    var SC = scroller(track, ts, 4, tgo);
    T.watch(ts); T.hover(ts); SC.place();
    var trs; w.addEventListener('resize', function () { clearTimeout(trs); trs = setTimeout(function () { SC.measure(); if (T.size() && cur) { tshow[cur](false); T.wake(); } SC.place(); }, 140); });
    w.__track = { T: T, go: tgo };
  }

  /* ---------- один відсоток ---------- */
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }, num = function (v) { var x = parseFloat(String(v).replace(/[^\d.,]/g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
  var pct = $('[data-pct]'), pctTouched = false;
  if (pct) {
    var pi = $$('input', pct), po = $('[data-pct-out]', pct), was = 1440000, praf = 0;
    var wide = function (el) { el.style.setProperty('--iw', Math.max(3, el.value.length * .62 + 1.1) + 'em'); };
    var pcalc = function () {
      var to = num(pi[0].value) * .01 * num(pi[1].value) * 12, from = was, t0 = 0;
      was = to; w.cancelAnimationFrame(praf);
      var put = function (v) { var s = fmt(v); po.textContent = s; po.style.fontSize = s.length > 10 ? 'calc(clamp(3.25rem,16.6vw,15rem)*' + (10 / s.length).toFixed(3) + ')' : ''; };
      if (still || Math.abs(to - from) < 1) { put(to); return; }
      praf = w.requestAnimationFrame(function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 420), e = 1 - Math.pow(1 - p, 3); put(from + (to - from) * e); if (p < 1) praf = w.requestAnimationFrame(f); });
    };
    pi.forEach(function (el) {
      wide(el);
      el.addEventListener('focus', function () { el.select(); });
      el.addEventListener('input', function () {
        var v = el.value.replace(/\D/g, '').slice(0, 9); el.value = v ? fmt(+v) : ''; wide(el); pcalc();
        if (!pctTouched) { pctTouched = true; ev('pct_used'); }
        var link = $('a[href^="/voronka/"]', pct); if (link) link.href = '/voronka/?n=' + num(pi[0].value) + '&c=' + num(pi[1].value);
      });
    });
  }

  /* ---------- тека аудиту: чотири аркуші ---------- */
  var folder = $('[data-folder]');
  if (folder && rich) {
    var ears = $$('[role=tab]', folder), sheets = $$('.sheet', folder), on = 0;
    sheets[0].classList.add('on');
    var turn = function (k, focus) {
      if (k === on) return;
      var a = sheets[on], b = sheets[k];
      sheets.forEach(function (s) { s.classList.remove('out', 'in'); });
      a.classList.remove('on'); a.classList.add('out'); b.classList.add('on', 'in');
      setTimeout(function () { a.classList.remove('out'); }, 560);
      ears.forEach(function (e, i) { e.setAttribute('aria-selected', i === k ? 'true' : 'false'); e.tabIndex = i === k ? 0 : -1; });
      if (focus) ears[k].focus();
      on = k;
    };
    ears.forEach(function (e, i) {
      e.addEventListener('click', function () { turn(i); });
      e.addEventListener('keydown', function (x) { var k = x.key === 'ArrowRight' ? 1 : x.key === 'ArrowLeft' ? -1 : 0; if (k) { x.preventDefault(); turn((i + k + 4) % 4, true); } });
    });
  }

  /* ---------- задачі ---------- */
  var TASKS = [
    { q: 'Найкращий менеджер продає вдвічі більше за інших і просить посаду керівника. Що робите?', best: 1, more: ['/rozbory/naikrashchyi-menedzher/', 'Розбір із цифрами'],
      o: [['Призначаю, він заслужив', 'Того самого дня відділ втрачає подвійні продажі. Чи отримає керівника, ще невідомо: продавати самому і вчити інших — різна робота.'],
          ['Лишаю в продажах і даю двох новачків під крило', 'Я зробив би так само. За два місяці побачите, чи вміє він учити, а продажі весь цей час не падають.'],
          ['Відмовляю, він потрібен у продажах', 'Після голого «ні» він почне шукати іншу роботу. Краще назвати умову і строк: що має статися, щоб він став керівником.']] },
    { q: 'Підтримці поставили KPI: закривати звернення за 10 хвилин. Норму виконано, а повторних звернень стало на третину більше. Ваше рішення?', best: 1, more: ['/business/zakon-gudharta/', 'Закон Ґудгарта в словнику'],
      o: [['Скоротити норму до семи хвилин', 'Стане гірше. Звернення й так закривають, аби встигнути, і на саму проблему лишатиметься ще менше часу.'],
          ['Додати другий показник: питання вирішено з першого разу', 'Так. Сама швидкість учить закривати звернення навіть тоді, коли проблема лишилася. Другий показник це виправляє.'],
          ['Найняти ще двох людей', 'Може знадобитися, але пізніше. Поки люди женуться за таймером, новеньких навчать того самого.']] },
    { q: 'Ви щовечора пишете менеджерам напряму, повз керівника продажів. План виконується. Що міняти?', best: 1, more: ['/rozbory/tretii-kerivnyk/', 'Розбір: третій керівник за два роки'],
      o: [['Нічого, працює ж', 'Працює, доки у вас вистачає вечорів. Керівник тим часом звикає чекати ваших рішень, і за пів року на його місці сидітиме старший менеджер.'],
          ['Писати тільки керівнику й домовитися, що він вирішує сам', 'Так. Перелік рішень, які він ухвалює без вас, краще записати. Перші тижні буде кортіти втрутитися.'],
          ['Знайти сильнішого керівника', 'Сильний піде першим: керувати йому не дадуть. Спершу вийдіть із чату менеджерів.']] }
  ];
  var task = $('[data-task]');
  if (task) {
    var tq = $('.task-q', task), to = $('.task-o', task), tr = $('.task-r', task), tn = $('[data-task-n]', task), ti = 0;
    var draw = function (focus) {
      var t = TASKS[ti]; tn.textContent = ti + 1; tq.textContent = t.q; to.innerHTML = ''; tr.hidden = true; tr.innerHTML = '';
      t.o.forEach(function (o, k) { var b = d.createElement('button'); b.type = 'button'; b.textContent = o[0]; b.addEventListener('click', function () { pick(k); }); to.appendChild(b); });
      if (focus) { tq.tabIndex = -1; tq.focus({ preventScroll: true }); }
    };
    var pick = function (k) {
      var t = TASKS[ti], bs = $$('button', to);
      bs.forEach(function (b, i) { b.disabled = true; if (i === k) b.classList.add('me'); if (i === t.best) b.classList.add('best'); });
      tr.innerHTML = '<p></p><div class="acts"><button class="btn" type="button">' + (ti < TASKS.length - 1 ? 'Наступна задача' : 'Спочатку') + '</button><a class="lnk" data-ev="task_more"></a></div>';
      $('p', tr).textContent = t.o[k][1] + (k === t.best ? '' : ' Я обрав би інше: «' + t.o[t.best][0].charAt(0).toLowerCase() + t.o[t.best][0].slice(1) + '».');
      var a = $('a', tr); a.href = t.more[0]; a.textContent = t.more[1];
      $('button', tr).addEventListener('click', function () { ti = (ti + 1) % TASKS.length; draw(true); });
      tr.hidden = false; ev('task_' + (ti + 1) + (k === t.best ? '_same' : '_other'));
    };
    draw();
  }

  /* ---------- ринок: одна крапка = одне оголошення ---------- */
  var mk = $('[data-market]');
  if (mk) {
    var mn = +mk.getAttribute('data-n') || 1600, mc = +mk.getAttribute('data-c') || 400, K = new Dots(mk, mn, { still: still, radius: 60, push: 1800 }), order = Dots.shuffle(mn, 31), FOG = Dots.rgb('#6A70A6');
    var mdraw = function (now) { var f = Dots.fit(mn, K.W, K.H); K.set(function (i, o) { var s = order[i]; o.x = f.x + (s % f.c + .5) * f.g; o.y = (Math.floor(s / f.c) + .5) * f.g + (K.H - f.rows * f.g) / 2; o.r = f.g * (i < mc ? .44 : .34); o.c = i < mc ? SUN : FOG; o.wait = (s % f.c) / 60; }, now); };
    if (!still) K.place(function (i, o) { o.x = K.W * ((i * 53 % 101) / 101); o.y = -20 - (i % 30) * 5; o.r = 1.4; o.c = FOG; });
    var once = false;
    if ('IntersectionObserver' in w) new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting && !once) { once = true; mdraw(); ob.disconnect(); } }, { threshold: .3 }).observe(mk); else mdraw(true);
    K.watch(mk); K.hover(mk.parentNode);
    w.addEventListener('resize', function () { setTimeout(function () { if (K.size() && once) mdraw(true); }, 160); });
  }

  /* ---------- портрет складається з крапок, потім стає фото ---------- */
  var face = $('[data-face]');
  if (face && !still && 'IntersectionObserver' in w) {
    var FACE = 'zzzzm552zzq2335665599764zzj247877776676677864zzh4457652i23h358543zy2222236766445676325433zx432h2346667644552g3g34zv432g3445422i24232j24zt23245432h2t23zr42234343443v44zp33h332g2t34k4zn2522x269a8h3574zn32w359deec8h5782zm3r2345679befffeb62g765zl3k2j2356899abcefffffdb43666zq364334578aababcdeffeeeed944652zo276555679bbbbabcdeeeeeeedb53543zn354567789accbaabcdeffeeeddc62553zj22h59988889abccb99bdefffffeddc84433zj4i49aa9a9abcddcbabdeffffeedbb95332zj32h48bbbbbbcdedddbccddddeefeccb8322zj2i37bbbcccccddddcbbbaaabddedcca4g3zn27abccccbbabbbba98877877acdcc7g2zn269acccba9888998765432234699cag3zn279bcba87656777754g2h3564g256g2zn49aba532i355664233233445g56427d3zl6aa9554444442g33g32g2h2g336ac6862zl785g467654323g9a453244466768cd954zm333g652h23g328c566445678a8cdd986zm27835245565563bfb699999bcc8cdca86zja9369958876667884bff7acdddedbaddc976zj5566aa98abaabbba4cffd6bcdeebaeecb985zj44679ab8bcddddc68efffb56779bdddcbac3zj44869abb9cdddb749deeedb4579abbbbbbbzk367479acca9854388abba8b667898899abazl685679bcb98765653554g4986677679ab8zm98768aba9985772g22259bb9666679bazn4a858999986788653347abca96679ab6zo78689877778997766789aa9978aacc5zo397898777777788998ab97568abbbb3zq57988876646544423233g48bbbb9zr368889863h2465789ab97899996zs5788997568889aa9bcddc977762zs3577888898887557acdeda6545zu4556678aaa998accdeeda54472zt3334458abbbccddddddc953393zt43223359abcccdddccb9642595zt452g233679aaaaaa98753g3796zt3642h234677766653222357a7zt28642h2g2333332i23468a9zu9864322l2222234578aazu88764332j22223346789aai2zq68876443322222334567889aai22zp4887655443334344567789a99j3322zn6787655444445556677999982i223333zl4667765555555555678999874j2h2223zj2567766555555555668998866q2zj3566655555555556689988a6k2zq356766555555556788889d3k2g2zo24566776665666777778ccl22g2zo345776655556677777be8m2h2zn34567776666667777ceb6m2h2zn534567766666678bedba2223k22g2zm597656666679bdecbbc6o22zp69abccddeeeddcbbebr2zp688abcddeddcceed3zzj89abbcdeeeeeee6zzk39bcdeeeeeefe8zzm5abddeedddc8zzo6acdddeeca2zzo27beffedb8zzq48cffedc5zzr6aefedd3zzs7cfeeczzt49dee9h73x', cells = [], pos = 0, q, ch;
    for (q = 0; q < FACE.length; q++) { ch = FACE.charCodeAt(q); if (ch > 102) pos += ch - 102; else { cells.push([pos % 60, Math.floor(pos / 60), parseInt(FACE[q], 16) / 15]); pos++; } }
    var fc = $('canvas', face), Q = null, back = 0;
    var portrait = function () {
      if (!Q) {
        Q = new Dots(fc, cells.length, { radius: 46, push: 2600 });
        fc.style.background = '#14152B';
        Q.place(function (i, o) { o.x = Q.W * ((i * 71 % 113) / 113); o.y = Q.H + 20 + (i % 50) * 7; o.r = 2; o.c = SUN; });
        Q.watch(face); Q.hover(face);
      }
      var g = Q.W / 60;
      Q.set(function (i, o) { var c = cells[i]; o.x = (c[0] + .5) * g; o.y = (c[1] + .5) * g; o.r = g * .56 * c[2]; o.c = SUN; o.wait = (75 - c[1]) / 110 + (i % 7) / 60; });
    };
    face.classList.add('dots');
    new IntersectionObserver(function (en, ob) { if (en[0].isIntersecting) { ob.disconnect(); portrait(); setTimeout(function () { face.classList.remove('dots'); }, 3000); } }, { threshold: .45 }).observe(face);
    face.addEventListener('pointerenter', function () { if (Q && !face.classList.contains('dots')) { clearTimeout(back); face.classList.add('dots'); portrait(); } });
    face.addEventListener('pointerleave', function () { back = setTimeout(function () { face.classList.remove('dots'); }, 500); });
  }

  /* ---------- чернетка повідомлення ---------- */
  var df = $('[data-draft]'), dtg = $('[data-draft-tg]'), dcp = $('[data-draft-copy]');
  if (df && dtg) {
    var dtext = function () {
      var t = $('input[name=t]:checked', df), s = df.elements.s.value.replace(/\s+/g, ' ').trim(), extra = '';
      if (pctTouched && pi) extra = ' Заявок на місяць: ' + pi[0].value.replace(/\u00a0/g, ' ') + ', середній чек: ' + pi[1].value.replace(/\u00a0/g, ' ') + ' грн.';
      if (!t && !s) return '';
      return ('Добрий день, Нікіто! ' + (t ? t.value + ' ' : '') + s + extra).trim();
    };
    var dsync = function () { var x = dtext(); dtg.href = 'https://t.me/konevkonev' + (x ? '?text=' + encodeURIComponent(x) : ''); if (dcp) dcp.hidden = !x; };
    df.addEventListener('input', dsync);
    df.addEventListener('change', function (e) { dsync(); if (e.target.name === 't') ev('draft_topic'); });
    df.addEventListener('submit', function (e) { e.preventDefault(); });
    dtg.addEventListener('click', function () { dsync(); if (dtext()) ev('draft_telegram'); });
    if (dcp) dcp.addEventListener('click', function () { try { navigator.clipboard.writeText(dtext()).then(function () { dcp.textContent = 'Скопійовано'; setTimeout(function () { dcp.textContent = 'Скопіювати текст'; }, 1800); }); } catch (e) { } });
    dsync();
  }

  /* ---------- плашка знизу відступає, коли на екрані вже є та сама дія ---------- */
  var bar = $('.bar');
  if (bar && 'IntersectionObserver' in w) {
    /* на екрані вже є та сама кнопка → плашка зайва; низ екрана зайнятий інструментом → плашка заважає */
    var on = {}, sync = function () { bar.classList.toggle('off', !!(stage && !stage.classList.contains('dark') && on.a0) || Object.keys(on).some(function (k) { return k !== 'a0' && on[k]; })); };
    var watch = function (key, list, margin) {
      var io = new IntersectionObserver(function (en) { en.forEach(function (e) { on[key + list.indexOf(e.target)] = e.isIntersecting && e.target.offsetWidth > 0; }); sync(); }, { rootMargin: margin });
      list.forEach(function (n) { io.observe(n); });
    };
    watch('a', $$('.hero .btn-hot,#kontakt .acts,.foot-l'), '0px');
    watch('b', $$('[data-nobar]'), '-80% 0px 0px 0px');
    if (stage && 'MutationObserver' in w) new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class'] });
  }

  /* питання до першої розмови: на широкому екрані відповіді видно одразу */
  if (w.matchMedia && matchMedia('(min-width:860px)').matches) $$('.qa').forEach(function (q) { q.open = true; });
})();
