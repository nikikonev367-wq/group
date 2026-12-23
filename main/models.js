/* Моделі для розборів: повзунки, крапки й висновок, який змінюється разом із цифрами. */
(function () {
  'use strict';
  var d = document, w = window, app = d.querySelector('[data-model]');
  if (!app) return;
  var still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }
  function fmt(n, k) { var s = Math.abs(n).toFixed(k || 0).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); if (s[1]) s[1] = s[1].replace(/0+$/, ''); return (n < 0 && +n.toFixed(k || 0) !== 0 ? '−' : '') + s[0] + (s[1] ? ',' + s[1] : ''); }
  function grn(n) { return Math.abs(n) >= 1e6 ? fmt(n / 1e6, 2) + '\u00a0млн\u00a0грн' : fmt(n) + '\u00a0грн'; }
  function pc(n, k) { return fmt(n, k === undefined ? 1 : k) + '%'; }
  function word(n, up, dn, eq) { return Math.abs(n) < .05 ? eq : (n > 0 ? up : dn) + ' на ' + pc(Math.abs(n)); }
  function sg(n, f) { return (n > 0 ? '+' : '') + f(n); }
  function plural(n, f) { n = Math.abs(Math.round(n)); return f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2]; }
  function nice(x) { var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), m = x / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
  var SUN = Dots.rgb('#FFD93B'), HOT = Dots.rgb('#FF5A2B'), SKY = Dots.rgb('#6E86FF'), FOG = Dots.rgb('#7E84B4'), WH = [1, 1, 1];

  /* Кожна модель: повзунки s, розрахунок f(v) → { n, bad, h, p, t, dots: [[група крапок], …] }.
     Група: n крапок кольору c у стовпчику k; порядок знизу вгору. */
  var MODELS = {
    'konversiia-vpala': {
      s: [['cold', 'Холодних заявок цього місяця', 300, 2000, 50, 1100], ['cw', 'Купують теплі', 8, 35, 1, 20, '%'], ['cc', 'Купують холодні', 1, 12, .5, 4, '%'], ['m', 'Маржа з одного продажу', 2000, 30000, 500, 10000, 'грн'], ['ad', 'Додатковий бюджет', 0, 600000, 10000, 300000, 'грн']],
      l: [['теплі', '#FF5A2B'], ['холодні', '#6E86FF'], ['купили', '#FFD93B']], cols: ['теплі, 500', 'холодні'],
      f: function (v) {
        var w0 = 500 * v.cw / 100, c0 = v.cold * v.cc / 100, sales = w0 + c0, conv = sales / (500 + v.cold) * 100, ex = sales - 120, net = ex * v.m - v.ad, drop = v.cw < 20 || v.cc < 4;
        return { n: pc(conv), bad: conv < 12, h: conv < 12 ? 'загальна конверсія, було 12%' : 'загальна конверсія не нижча, ніж була',
          p: 'Продажів ' + fmt(sales) + ' замість 120. ' + (ex > 0 ? 'Додаткові ' + fmt(ex) + ' принесли ' + grn(ex * v.m) + ', реклама під них коштувала ' + grn(v.ad) + ': <b>' + sg(net, grn) + '</b>.' : 'Реклама коштувала ' + grn(v.ad) + ', а додаткових продажів немає.'),
          t: drop ? 'Тепер питання до відділу є: ' + (v.cw < 20 ? 'теплі стали купувати рідше (' + pc(v.cw) + ' замість 20%)' : 'холодні стали купувати рідше (' + pc(v.cc) + ' замість 4%)') + '. Ідемо слухати дзвінки.' : ex > 0 && net < 0 ? 'Відділ працює як раніше. Реклама окупиться, коли маржа з продажу буде від ' + grn(v.ad / ex) + ' або бюджет до ' + grn(ex * v.m) + '.' : 'Відділ працює як раніше, і реклама окупилася. Бюджет можна піднімати далі, доки холодні купують не рідше.',
          dots: [[0, w0, SUN], [0, 500 - w0, HOT], [1, c0, SUN], [1, v.cold - c0, SKY]], cols: ['теплі, 500', 'холодні, ' + fmt(v.cold)] };
      }
    },
    'znyzhka-20': {
      s: [['vc', 'Змінні витрати, частка ціни', 10, 90, 1, 60, '%'], ['dc', 'Знижка', 5, 50, 1, 20, '%'], ['up', 'Приріст продажів', 0, 200, 5, 30, '%']],
      l: [['маржа без знижки', '#FFFFFF'], ['маржа зі знижкою', '#FFD93B'], ['недобір', '#FF5A2B']], cols: ['без знижки', 'зі знижкою'],
      f: function (v) {
        var a = 1e6 * (1 - v.vc / 100), u = 10000 * (1 - v.dc / 100) - 100 * v.vc, b = 100 * (1 + v.up / 100) * u, need = u > 0 ? (10000 - 100 * v.vc) / u - 1 : Infinity, df = b - a, k = 5000;
        return { n: sg(df, grn), bad: df < 0, h: df < 0 ? 'втратили на акції' : 'заробили на акції',
          p: 'Без знижки 100 продажів по 10 000 грн дають ' + grn(a) + ' маржі. Зі знижкою продажів ' + fmt(100 + v.up) + ', а маржа ' + grn(b) + '. Виручка при цьому ' + word((1 + v.up / 100) * (1 - v.dc / 100) * 100 - 100, 'зросла', 'впала', 'не змінилася') + '.',
          t: u <= 0 ? 'За такої знижки кожен продаж іде в мінус. Що більше продасте, то більше втратите.' : 'Акція виходить у нуль, якщо продажів побільшає на ' + pc(need * 100, 0) + '. ' + (v.up / 100 >= need ? 'Тут вона окупилася.' : 'Зараз приріст ' + pc(v.up, 0) + '.'),
          dots: [[0, a / k, WH], [1, Math.max(0, Math.min(a, b)) / k, SUN], [1, Math.max(0, b - a) / k, SUN], [1, Math.max(0, a - Math.max(0, b)) / k, HOT]] };
      }
    },
    'plan-85': {
      s: [['ld', 'Заявок прийшло (у плані 2 000)', 1000, 3000, 50, 1600], ['cv', 'Конверсія (у плані 10%)', 4, 16, .5, 10.5, '%'], ['ch', 'Середній чек (у плані 50 000)', 30000, 70000, 200, 50600, 'грн']],
      l: [['виконали', '#FFD93B'], ['недобір', '#FF5A2B'], ['понад план', '#FFFFFF']], cols: ['заявки', 'конверсія', 'чек', 'виручка'],
      f: function (v) {
        var plan = 1e7, fact = v.ld * v.cv / 100 * v.ch, r = [v.ld / 2000, v.cv / 10, v.ch / 50000], names = ['заявки', 'конверсія', 'чек'], gap = fact - plan, lg = Math.log(fact / plan), parts = r.map(function (x) { return Math.abs(lg) < 1e-6 ? 0 : Math.log(x) / lg * gap; }), low = parts.indexOf(Math.min.apply(0, parts));
        var ds = [];
        r.concat([fact / plan]).forEach(function (x, k) { ds.push([k, Math.min(1, x) * 100, SUN]); if (x < 1) ds.push([k, (1 - x) * 100, HOT]); if (x > 1) ds.push([k, Math.min(100, (x - 1) * 100), WH]); });
        return { n: pc(fact / plan * 100, 0), bad: fact < plan, h: 'плану, ' + grn(fact) + ' із 10 млн',
          p: 'Вклад кожного множника: ' + names.map(function (n, k) { return n + ' ' + sg(Math.round(parts[k] / 1e4) * 1e4, grn); }).join(', ') + '.',
          t: gap >= 0 ? 'План виконано. Подивіться, який множник витягнув результат: наступного кварталу на нього й спиратиметеся.' : low === 0 ? 'Недобір дали заявки. Керівник продажів на них не впливає, тож розмова має бути з тим, хто відповідає за рекламу, і про те, звідки взялося число 2 000.' : low === 1 ? 'Недобір дала конверсія. Тут уже питання до відділу: порівняйте менеджерів між собою і канали між собою.' : 'Недобір дав чек. Перевірте знижки й те, які продукти відділ пропонує першими.',
          dots: ds };
      }
    },
    'ltv-cac': {
      s: [['cac', 'Залучення одного клієнта', 1000, 30000, 500, 9000, 'грн'], ['mm', 'Маржа з клієнта на місяць', 300, 6000, 100, 1500, 'грн'], ['life', 'Клієнт лишається, місяців', 2, 36, 1, 18], ['add', 'Додаткових клієнтів щомісяця', 20, 300, 10, 100]],
      l: [['гроші, яких бракує', '#FF5A2B'], ['гроші, які з’явилися', '#FFD93B']], cols: 'm18',
      f: function (v) {
        /* каса місяць за місяцем: платимо за нових клієнтів одразу, маржа приходить, доки клієнт лишається */
        var flow = function (cac) { var cash = 0, r = { low: 0, lowM: 0, ser: [], back: 0 }, m; for (m = 1; m <= 18; m++) { cash += v.add * (v.mm * Math.min(m, v.life) - cac); r.ser.push(cash); if (cash < r.low) { r.low = cash; r.lowM = m; } if (!r.back && cash >= 0) r.back = m; } return r; };
        var ltv = v.mm * v.life, pay = v.cac / v.mm, A = flow(v.cac), low = A.low, lowM = A.lowM, ser = A.ser, back = A.back, half = -flow(v.cac / 2).low;
        var unit = nice(Math.max(10000, Math.max.apply(0, ser.map(Math.abs)) / 50)), ds = [];
        ser.forEach(function (x, q) { ds.push([q, Math.abs(x) / unit, x < 0 ? HOT : SUN, x < 0 ? -1 : 1]); });
        return { n: grn(low), bad: low < 0, h: low < 0 ? 'найглибша яма, місяць ' + lowM : 'ями немає',
          p: 'LTV ' + grn(ltv) + ' проти CAC ' + grn(v.cac) + ', співвідношення ' + fmt(ltv / v.cac, 1) + '. Клієнт окупається за ' + fmt(pay, 1) + ' міс.' + (back ? ' Каса вийде з мінуса на ' + back + '-й місяць.' : ' За півтора року каса так і не вийде з мінуса.'),
          t: ltv <= v.cac ? 'Клієнт не окупає себе взагалі. Зростання лише прискорить збитки.' : low < 0 ? 'Щоб рости таким темпом, потрібно ' + grn(-low) + ' вільних грошей. Якби залучення коштувало вдвічі менше, ' + (half > 0 ? 'вистачило б ' + grn(half) + '.' : 'ями не було б зовсім.') : 'Клієнт окупається першого ж місяця, тому ріст оплачує себе сам.',
          dots: ds, zero: true, unit: 'Одна крапка: ' + grn(unit) };
      }
    },
    'naikrashchyi-menedzher': {
      s: [['tm', 'Менеджерів у відділі', 3, 20, 1, 8], ['k', 'Найкращий продає більше за інших', 1.2, 4, .1, 2, '×'], ['av', 'Продажів у решти на місяць', 4, 40, 1, 10], ['mo', 'Місяців на пошук заміни', 0, 8, 1, 2]],
      l: [['продажі команди', '#FFFFFF'], ['продажі найкращого', '#FFD93B'], ['зникнуть', '#FF5A2B']], cols: ['зараз', 'поки шукаєте', 'із новачком'],
      f: function (v) {
        var star = v.av * v.k, now = v.av * (v.tm - 1) + star, gap = v.av * (v.tm - 1), after = v.av * v.tm, need = now / after - 1, need0 = now / gap - 1, lost = star * v.mo;
        return { n: '+' + pc(need * 100), bad: need > .1, h: 'стільки має додати команда, щоб обмін окупився',
          p: 'Зараз відділ робить ' + fmt(now) + ' продажів на місяць. Після призначення лишиться ' + fmt(gap) + ', а з новим менеджером буде ' + fmt(after) + '.' + (v.mo ? ' Поки шукаєте заміну, зникне ' + fmt(lost) + ' ' + plural(lost, ['продаж', 'продажі', 'продажів']) + ', і решта мала б продавати на ' + pc(need0 * 100, 0) + ' більше.' : ''),
          t: need > .15 ? 'У такому маленькому відділі керівник має бути справді сильним: ' + pc(need * 100, 0) + ' приросту від управління — це дуже багато.' : need > .06 ? 'Можливо, якщо він уже зараз когось навчив. Дайте йому двох новачків на два місяці й подивіться на їхні цифри.' : 'У великому відділі один продавець важить мало. Питання вже лише в тому, чи хоче він керувати людьми.',
          dots: [[0, gap, WH], [0, star, SUN], [1, gap, WH], [1, star, HOT], [2, after, WH], [2, Math.max(0, now - after), HOT]] };
      }
    },
    'deshevi-zaiavky': {
      s: [['a', 'Заявка раніше', 100, 1500, 20, 500, 'грн'], ['b', 'Заявка тепер', 50, 1500, 10, 300, 'грн'], ['ca', 'Купували раніше', 1, 25, .5, 8, '%'], ['cb', 'Купують тепер', .5, 25, .5, 3.5, '%']],
      l: [['заявки', '#7E84B4'], ['оплати', '#FFD93B']], cols: ['раніше', 'тепер'],
      f: function (v) {
        var bud = 300000, la = bud / v.a, lb = bud / v.b, pa = la * v.ca / 100, pb = lb * v.cb / 100, ca = v.a / v.ca * 100, cb = v.b / v.cb * 100, ch = (cb / ca - 1) * 100, k = Math.max(1, (la + lb) / 1500), need = v.ca * v.b / v.a;
        return { n: sg(ch, function (x) { return pc(x, 0); }), bad: ch > 0, h: ch > 0 ? 'подорожчала одна оплата' : 'подешевшала одна оплата',
          p: 'На ті самі 300 000 грн раніше було ' + fmt(la) + ' заявок і ' + fmt(pa) + ' ' + plural(pa, ['оплата', 'оплати', 'оплат']) + ', тепер ' + fmt(lb) + ' заявок і ' + fmt(pb) + ' ' + plural(pb, ['оплата', 'оплати', 'оплат']) + '. Одна оплата коштує ' + grn(cb) + ' замість ' + grn(ca) + '.',
          t: ch > 0 ? 'Премію рано. Новий канал був би вигідний, якби з нього купували від ' + pc(need) + '.' : 'Премія заслужена: дешевша і заявка, і оплата. Перевірте тільки, чи не падає чек.',
          dots: [[0, pa / k, SUN], [0, (la - pa) / k, FOG], [1, pb / k, SUN], [1, (lb - pb) / k, FOG]], unit: k > 1.01 ? 'Одна крапка: ' + fmt(k, 1) + ' заявки' : '' };
      }
    },
    'pidniaty-tsinu': {
      s: [['m', 'Маржа зараз', 10, 90, 1, 40, '%'], ['up', 'Піднімаємо ціну на', 1, 50, 1, 10, '%'], ['ls', 'Клієнтів піде', 0, 70, 1, 12, '%']],
      l: [['лишилися', '#FFD93B'], ['пішли', '#7E84B4'], ['межа, далі втрачаєте', '#FF5A2B']], cols: ['100 клієнтів'],
      f: function (v) {
        var lim = v.up / (v.m + v.up) * 100, res = (100 - v.ls) * (v.m + v.up) / v.m - 100, li = Math.round(lim), stay = 100 - v.ls;
        return { n: pc(lim, 0), bad: v.ls > lim, h: 'клієнтів можна втратити без шкоди для прибутку',
          p: 'Якщо піде ' + pc(v.ls, 0) + ', маржа <b>' + word(res, 'зросте', 'впаде', 'не зміниться') + '</b>, а роботи в команди стане менше на ті самі ' + pc(v.ls, 0) + '.',
          t: v.ls <= lim ? 'Підвищення виправдане, навіть якщо частина клієнтів образиться. Запас ще ' + pc(lim - v.ls, 0) + '.' : 'Забагато втрат. За такої маржі ціну можна підняти, тільки якщо піде не більше ніж ' + pc(lim, 0) + '.',
          dots: [[0, stay, SUN], [0, Math.min(v.ls, li), FOG], [0, Math.max(0, v.ls - li), HOT]], wide: true };
      }
    },
    'shche-piat-menedzheriv': {
      s: [['ld', 'Заявок на місяць', 300, 3000, 50, 1200], ['nm', 'Менеджер устигає обробити', 40, 250, 10, 100], ['mg', 'Менеджерів зараз', 2, 25, 1, 10], ['ad', 'Наймаємо ще', 0, 10, 1, 5], ['pr', 'Маржа з продажу', 1000, 20000, 500, 6000, 'грн']],
      l: [['оброблені заявки', '#FFD93B'], ['не дочекалися', '#FF5A2B'], ['порожні години', '#7E84B4']], cols: ['зараз', 'після найму'],
      f: function (v) {
        var SAL = 45000, sales = function (k) { var cap = k * v.nm, a = Math.min(v.ld, cap); return a * .1 + (v.ld - a) * .02; }, net = function (k) { return sales(v.mg + k) * v.pr - (v.mg + k) * SAL; }, base = net(0), df = net(v.ad) - base, best = 0, k; for (k = 1; k <= 15; k++) if (net(k) > net(best) + 1) best = k;
        var c0 = v.mg * v.nm, c1 = (v.mg + v.ad) * v.nm, u = Math.max(1, Math.max(v.ld, c1) / 700);
        return { n: sg(df, grn), bad: df < 0, h: 'на місяць від такого найму',
          p: 'Відділ устигає обробити ' + fmt(Math.min(c0, v.ld)) + ' заявок із ' + fmt(v.ld) + '. Після найму зможе ' + fmt(c1) + '. Обдзвонена заявка купує в 10% випадків, та, що не дочекалася, у 2%. Менеджер коштує 45 000 грн.',
          t: best === 0 ? 'Наймати нікого: людей уже досить, бракує заявок або швидкості.' : best === v.ad ? 'Рівно стільки й треба.' : 'Найвигідніше найняти ' + best + '. ' + (v.ad > best ? 'Решті вже нема кому дзвонити.' : 'Кожен наступний ще окупається.'),
          dots: [[0, Math.min(v.ld, c0) / u, SUN], [0, Math.max(0, v.ld - c0) / u, HOT], [0, Math.max(0, c0 - v.ld) / u, FOG], [1, Math.min(v.ld, c1) / u, SUN], [1, Math.max(0, v.ld - c1) / u, HOT], [1, Math.max(0, c1 - v.ld) / u, FOG]], unit: u > 1.01 ? 'Одна крапка: ' + fmt(u, 1) + ' заявки' : '' };
      }
    }
  };

  var name = app.getAttribute('data-model'), M = MODELS[name];
  if (!M) return;
  var form = $('.mod-c', app), v = {}, cv = $('canvas', app), N = 2200, F = new Dots(cv, N, { still: still, radius: 48, push: 2000 }), xl = $('.mod-x', app);
  M.s.forEach(function (s) {
    v[s[0]] = s[5];
    var l = d.createElement('label'); l.className = 'rng';
    l.innerHTML = '<span class="rng-t"><span></span><output></output></span><input type="range">';
    $('span span', l).textContent = s[1].replace(/(\d) (?=\d{3})/g, '$1\u00a0');
    var i = $('input', l); i.min = s[2]; i.max = s[3]; i.step = s[4]; i.value = s[5]; i.name = s[0];
    form.insertBefore(l, $('.mod-reset', form));
  });
  $('.mod-l', app).innerHTML = M.l.map(function (x) { return '<span style="--c:' + x[1] + '">' + x[0] + '</span>'; }).join('');

  function plot(R, now) {
    var W = F.W, H = F.H, m18 = M.cols === 'm18', cols = m18 ? 18 : (R.cols || M.cols).length, gap = m18 ? Math.max(2, W * .008) : Math.max(14, W * .06), sums = [], neg = [], i;
    for (i = 0; i < cols; i++) { sums[i] = 0; neg[i] = 0; }
    var gr = R.dots.map(function (x) { var n = Math.max(0, Math.round(x[1])); if (x[3] === -1) neg[x[0]] += n; else sums[x[0]] += n; return [x[0], n, x[2], x[3] || 1]; });
    var top = Math.max.apply(0, sums), low = Math.max.apply(0, neg), big = Math.max(1, top + low), cw = (W - gap * (cols - 1)) / cols, best = 0, per = 1, p, g, need = function (q) { return Math.ceil(top / q) + Math.ceil(low / q) + (low ? .6 : 0); };
    for (p = 1; p <= 90; p++) { g = Math.min(cw / p, (H - 4) / Math.max(1, need(p))); if (g > best) { best = g; per = p; } }
    g = Math.min(best, m18 ? 15 : 30); var z = Math.ceil(low / per) * g, base = H - 2 - z - (low ? g * .3 : 0), at = [], seen = [], map = [], id = 0;
    for (i = 0; i < cols; i++) at[i] = seen[i] = 0;
    gr.forEach(function (x) { for (var q = 0; q < x[1] && id < N; q++) map[id++] = [x[0], x[3] === -1 ? seen[x[0]]++ : at[x[0]]++, x[2], x[3]]; });
    F.set(function (k, o) {
      var m = map[k];
      if (!m) { o.r = 0; o.a = 0; o.x = W / 2; o.y = H + 20; return; }
      var x0 = m[0] * (cw + gap) + (cw - per * g) / 2, r = Math.floor(m[1] / per);
      o.x = x0 + (m[1] % per + .5) * g; o.y = m[3] === -1 ? base + g * .6 + (r + .5) * g : base - (r + .5) * g; o.r = g * .41; o.c = m[2]; o.wait = (m[1] % 60) / 700;
    }, now);
    var names = m18 ? ['місяць 1', '', '', '', '', '6', '', '', '', '', '', '12', '', '', '', '', '', '18'] : (R.cols || M.cols);
    xl.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))'; xl.style.columnGap = gap + 'px'; xl.classList.toggle('m18', m18);
    xl.innerHTML = names.map(function (t) { return '<span>' + t + '</span>'; }).join('');
  }
  function paint(now) {
    M.s.forEach(function (s) { var i = $('input[name="' + s[0] + '"]', form); i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); $('output', i.parentNode).textContent = (s[6] === '×' ? '×' : '') + fmt(v[s[0]], s[4] < 1 ? 1 : 0) + (s[6] === '%' ? '%' : s[6] && s[6] !== '×' ? '\u00a0' + s[6] : ''); });
    var R = M.f(v), n = $('.num', app);
    n.textContent = R.n; n.classList.toggle('bad', !!R.bad);
    $('.mod-r h3', app).textContent = R.h; $('.mod-p', app).innerHTML = R.p.replace(/(\d) (?=\d{3})/g, '$1\u00a0'); $('.mod-t', app).textContent = R.t; $('.mod-u', app).textContent = R.unit || '';
    plot(R, now);
  }
  var used = false;
  form.addEventListener('input', function (e) { if (e.target.type !== 'range') return; v[e.target.name] = +e.target.value; paint(false); if (!used) { used = true; ev('model_' + name); } $('.mod-reset', form).hidden = false; });
  $('.mod-reset', form).addEventListener('click', function () { M.s.forEach(function (s) { v[s[0]] = s[5]; $('input[name="' + s[0] + '"]', form).value = s[5]; }); paint(false); this.hidden = true; });
  F.watch(cv); F.hover($('.mod-v', app)); paint(false);
  function fit() { if (F.size()) plot(M.f(v), true); }
  if (w.ResizeObserver) new ResizeObserver(function () { w.requestAnimationFrame(fit); }).observe(cv); else w.addEventListener('resize', function () { setTimeout(fit, 150); });
  w.__model = { M: M, MODELS: MODELS };
})();
