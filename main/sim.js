/* Рік у кріслі CEO. Вісім рішень, одна каса.
   Модель навчальна: реклама, місткість відділу, конверсія, маржа, повторні покупки, настрій команди.
   Рахує 12 місяців із рішеннями і ще три після, бо ціну грудневих рішень видно лише навесні. Гроші в тисячах гривень. */
(function () {
  'use strict';
  var d = document, w = window, app = d.querySelector('[data-sim]');
  if (!app) return;
  var still = w.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  function ev(n) { try { if (w.clarity) w.clarity('event', n); } catch (e) { } }

  function run(a) {
    // a: масив із 8 відповідей 0..2
    const s = {
      cash: 2000, price: 24, varc: 8, warm: 400, ads: 600, cw: .18, cc: .05, mgr: 10, norm: 180, fixed: 1020, mpay: 45,
      rep: .10, team: 60, inst: 0, buyers: [130, 130, 130], due: [0, 0, 0, 0], loan: 0, gap: 0,
      cheap: 0, cq: 1, load: 1,
    };
    const hist = [], add = {}; // add[m] = [{k,v}] одноразові витрати/доходи; mods за місяцями
    const m1 = (m, f) => { (add[m] = add[m] || []).push(f); };
    // ---- Q1
    if (a[0] === 0) s.ads = 1200;
    if (a[0] === 1) s.ads = 750;
    if (a[0] === 2) { m1(2, () => { s.cw += .007; s.cc += .002; }); }
    if (a[1] === 0) { // зірка стає керівником
      s.mgr -= 1; s.cq *= .90; m1(3, () => { s.mgr += 1; }); m1(3, () => { s.cq *= 1.0; }); s.team -= 5;
    }
    if (a[1] === 1) { s.fixed += 25; m1(3, () => { s.cq *= 1.035; }); s.team += 5; }
    if (a[1] === 2) { m1(2, () => { s.mgr -= 1; s.cq *= .90; }); m1(4, () => { s.mgr += 1; }); s.team -= 8; }
    // ---- Q2
    if (a[2] === 0) { m1(4, () => { s.disc = .20; s.dv = 1.24; }); m1(7, () => { s.disc = 0; s.dv = .93; }); m1(9, () => { s.dv = 1; }); }
    if (a[2] === 1) { m1(4, () => { s.inst = .35; s.dv = 1.12; }); }
    if (a[2] === 2) { m1(4, () => { s.dv = .97; }); m1(6, () => { s.dv = 1.045; }); m1(4, () => { s.team += 2; }); }
    if (a[3] === 0) { m1(5, () => { s.mgr += 4; }); m1(4, () => { s.cash -= 60; }); }
    if (a[3] === 1) { m1(4, () => { s.cq *= .95; s.team -= 9; }); }
    if (a[3] === 2) { m1(5, () => { s.filter = 1; s.fixed += 40; }); }
    // ---- Q3
    if (a[4] === 0) { m1(7, () => { s.cheap = 300; s.fixed += 20; }); m1(7, () => { s.cash -= 80; }); }
    if (a[4] === 1) { m1(8, () => { s.cc *= 1.10; }); m1(7, () => { s.team += 3; }); }
    if (a[4] === 2) { m1(7, () => { s.ads *= .67; }); m1(9, () => { s.warm *= .95; }); }
    if (a[5] === 0) { m1(7, () => { s.cash -= 500; }); m1(10, () => { s.rep = .21; }); }
    if (a[5] === 1) { m1(7, () => { s.cash -= 120; }); m1(9, () => { s.rep = .13; }); m1(12, () => { s.rep = .19; }); }
    // ---- Q4
    if (a[6] === 0) { m1(11, () => { s.sale = 1; }); m1(12, () => { s.sale = 0; s.post = .68; }); m1(13, () => { s.post = .82; }); m1(14, () => { s.post = .94; }); m1(15, () => { s.post = 1; }); m1(11, () => { s.team -= 4; }); }
    if (a[6] === 1) { m1(11, () => { s.cash -= 50; s.extra = 30; s.old = 420; }); m1(12, () => { s.extra = 0; s.old = 0; }); }
    if (a[6] === 2) { m1(11, () => { s.team += 5; }); }
    if (a[7] === 0) { m1(11, () => { s.cq *= .92; s.team -= 8; }); m1(14, () => { s.cq *= 1.06; }); }
    if (a[7] === 1) { m1(11, () => { s.cq *= .98; s.team += 8; }); m1(12, () => { s.cq *= 1.045; }); }
    if (a[7] === 2) { m1(12, () => { s.mgr -= 2; s.cq *= .94; s.team -= 13; }); m1(14, () => { s.mgr += 2; s.cash -= 60; }); }
    s.disc = 0; s.dv = 1; s.sale = 0; s.post = 1; s.extra = 0; s.filter = 0;
    for (let m = 1; m <= 15; m++) {
      (add[m] || []).forEach(f => f());
      const cpl = .5 * Math.pow(s.ads / 600, .15);          // тис. грн за заявку
      let cold = s.ads / cpl, ccv = s.cc;
      if (s.filter) { ccv = s.cc * 1.47; cold *= .64; }
      const cheap = s.cheap / .3;                             // дешевий канал: 300 грн за заявку
      const leads = s.warm + cold + cheap + (s.old || 0), cap = s.mgr * s.norm;
      const load = leads / cap, over = load > 1 ? Math.pow(1 / load, .62) : 1;
      const mood = 1 + (s.team - 60) / 420;
      const conv = over * s.cq * mood * s.dv * s.post;
      let sales = (s.warm * s.cw + cold * ccv + cheap * .017) * conv + s.extra * Math.min(1, over * mood);
      let price = s.price * (1 - s.disc);
      let promo = 0;
      if (s.sale) { promo = sales * .75; }
      const reps = s.rep * s.buyers.slice(-3).reduce((x, y) => x + y, 0) / 3;
      const rev = sales * price + promo * s.price * .6 + reps * s.price;
      const units = sales + promo + reps;
      const margin = rev - units * s.varc - (s.inst ? rev * s.inst * .04 : 0);
      const costs = s.ads + s.cheap + s.mgr * s.mpay + s.fixed;
      // розстрочка: половина суми з частини клієнтів приходить через три місяці
      const later = sales * price * s.inst * .5;
      s.due.push(later); const back = s.due[s.due.length - 3] || 0;
      let flow = margin - costs - later + back;
      s.cash += flow;
      if (s.cash < 0 && !s.gap) { s.gap = m; }
      if (s.cash < 0) { s.cash += s.cash * .02; if (m === s.gap) s.team -= 8; }
      s.buyers.push(sales + promo);
      hist.push({ m, cash: s.cash, rev, profit: margin - costs, sales: units, load, team: s.team, leads });
    }
    return { cash: s.cash, dec: hist[11].cash, hist, team: Math.max(0, Math.min(100, s.team)), gap: s.gap };
  }

  var M = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень', 'Січень', 'Лютий', 'Березень'];
  var IN = ['січні', 'лютому', 'березні', 'квітні', 'травні', 'червні', 'липні', 'серпні', 'вересні', 'жовтні', 'листопаді', 'грудні', 'січні', 'лютому', 'березні'];
  function th(n) { return String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
  function grn(k) { return (k < 0 ? '−' : '') + th(Math.round(k / 10) * 10000) + '\u00a0грн'; }
  function mth(n) { return n + '\u00a0' + (n === 1 ? 'місяць' : n < 5 ? 'місяці' : 'місяців'); }
  function mln(k) { var a = Math.abs(k); return (k < 0 ? '−' : '') + (a >= 995 ? (a / 1000).toFixed(1).replace('.', ',').replace(',0', '') + '\u00a0млн\u00a0грн' : th(Math.round(a / 10) * 10) + '\u00a0тис.\u00a0грн'); }

  var WHO = { M: ['Марта', 'засновниця', '#FF5A2B'], I: ['Ірина', 'продажі', '#2B4BFF'], D: ['Денис', 'маркетинг', '#8FA2FF'], P: ['Павло', 'фінанси', '#FFD93B'], Y: ['Юля', 'продукт', '#FFFFFF'], O: ['Олег', 'менеджер', '#FF8A63'] };

  /* Питання: коли, хто, що пише; варіанти; відповіді колег; чому варіант був найкращим у вашій ситуації */
  var Q = [
    { m: 0, by: 'M', t: 'З новим роком! До грудня хочу вдвічі більшу виручку. Подвоюємо рекламу?',
      o: ['Подвоюємо з понеділка', 'Спершу порахую, скільки заявок витримає відділ', 'Рекламу не чіпаю, лагодимо відповіді на заявки'],
      r: [[['M', 'Оце я розумію!'], ['I', 'А хто все це обдзвонить? Нас десятеро, і ми вже на межі.']],
          [['I', 'Стеля 1 800 на місяць, якщо ніхто не хворіє. Зараз приходить 1 600.'], ['D', 'Тоді додаю чверть бюджету, щоб упертися рівно в неї.']],
          [['I', 'Нарешті. Зараз людина чекає першої відповіді чотири години.'], ['M', 'Скромно. Але добре, подивлюся на цифри.']]],
      y: ['Подвоєна реклама окупилася лише тому, що далі ви розвантажили відділ і навчилися повертати клієнтів.', 'Реклама виросла рівно настільки, наскільки вистачало рук у відділі.', 'Відділ уже був майже на стелі: 1 600 заявок із 1 800 можливих. Швидша відповідь дала продажі без жодної гривні реклами.'],
      s: 'Реклама' },
    { m: 1, by: 'I', t: 'Олег знову продав удвічі більше за всіх. Просить посаду керівника групи й натякає на інші пропозиції.',
      o: ['Призначаю. Заслужив', 'Лишаю в продажах: вищий відсоток і двоє новачків під крило', 'Ні. Він потрібен мені в продажах'],
      r: [[['O', 'Дякую! Завтра проведу першу планірку.'], ['P', 'Його угоди поки нема кому закривати. Мінус десята частина продажів, доки не знайдемо заміну.']],
          [['O', 'Новачків беру. А відсоток підпишемо сьогодні?']],
          [['I', 'Олег написав заяву. Два тижні відпрацює.']]],
      y: ['Команда отримала керівника, а нова людина закрила його план.', 'Кожен місяць без Олегових угод коштує десяту частину продажів. А двоє навчених новачків лишаються з вами надовго.', 'Подвійні продажі лишилися у відділі.'],
      s: 'Олег' },
    { m: 3, by: 'I', t: 'Конкуренти дали мінус 30%. Відділ просить знижку 20% на квартал, бо «клієнти йдуть».',
      o: ['Даємо 20% усім на квартал', 'Ціну лишаємо, пропонуємо оплату частинами', 'Нічого не міняємо, тренуємо розмову про ціну'],
      r: [[['P', 'З кожного продажу лишалося 16 000 грн, тепер 11 200. Щоб заробити стільки ж, треба продати на 43% більше.']],
          [['P', 'Продажів побільшає, але частина грошей прийде за два місяці. Тримаю касу на контролі.']],
          [['I', 'Перші тижні буде боляче. Щовівторка слухаємо дзвінки разом.']]],
      y: ['Додаткові продажі перекрили втрачену маржу.', 'Багатьом клієнтам потрібен був час на оплату. Частини додали продажів, а маржа лишилася цілою.', 'Маржа ціла, і гроші приходять одразу. З вашою касою це важило більше за додаткові продажі.'],
      s: 'Знижка' },
    { m: 4, by: 'I', t: function (h) { return h.load > 1.04 ? 'На менеджера припадає ' + Math.round(h.load * 180) + ' заявок за норми 180. Не встигаємо, люди чекають по пів дня.' : 'Людей начебто вистачає, а заявка все одно чекає відповіді чотири години. Що робимо?'; },
      o: ['Наймаємо ще чотирьох менеджерів', 'Новий KPI: відповісти за 10 хвилин, інакше без премії', 'Холодні заявки спершу заповнюють коротку анкету'],
      r: [[['P', 'Плюс 180 000 грн зарплат щомісяця. Окупиться, якщо їм буде кому дзвонити.']],
          [['I', 'Тепер усі відповідають за дев’ять хвилин. Пишуть «Вітаю, скоро з вами зв’яжемося» і зникають.']],
          [['D', 'Третина холодних відсіялася. Решта питає вже про дату старту.']]],
      y: ['Заявок було більше, ніж відділ міг обробити. Нові люди перетворили чергу на продажі.', 'Швидка відповідь утримала частину заявок.', 'Анкета прибрала з черги тих, хто не збирався купувати. До решти менеджери встигли вчасно.'],
      s: 'Черга заявок' },
    { m: 6, by: 'D', t: 'Є прорив! Новий канал дає заявку за 300 грн замість 500. Дайте ще 300 000 на місяць. І про премію не забудьте :)',
      o: ['Молодці! Даю бюджет і премію', 'Спершу покажіть, скільки коштує одна оплата звідти', 'Реклами й так забагато. Ріжемо на третину'],
      r: [[['I', 'Дзвонимо. Половина думала, що навчання безкоштовне.']],
          [['D', 'Порахував. Заявка дешевша, але одна оплата коштує 17 600 грн замість 10 000. Переношу гроші туди, де купують.']],
          [['P', 'Каса видихнула. Денис попереджає, що восени заявок буде менше.']]],
      y: ['Відділ витримав нові заявки, і вони додали грошей.', 'Дешева заявка купувала втричі рідше. Одна оплата з неї коштувала 17 600 грн замість 10 000.', 'Відділ не встигав обробити навіть те, що було. Менше реклами означало менше згорілих заявок.'],
      s: 'Дешеві заявки' },
    { m: 7, by: 'Y', t: 'Випускники закінчують курс і йдуть назавжди. Дайте 500 000 на другий рівень, і частина з них лишиться.',
      o: ['Даю 500 000, робимо', 'Спершу пілот на одному потоці, 120 000', 'Не зараз, план горить'],
      r: [[['Y', 'Стартуємо в жовтні. Список охочих уже є.']],
          [['Y', 'Пілот у вересні. Якщо спрацює, з грудня відкриємо для всіх.']],
          [['Y', 'Зрозуміла. Цього місяця пішли ще понад сто людей, які нам довіряли.']]],
      y: ['Клієнт, який уже вчився, купує без реклами й довгих дзвінків. Що більше людей пройшло курс, то більше дає другий рівень.', 'Пілот коштував учетверо менше, а майже той самий дохід почався лише на кілька місяців пізніше.', 'Гроші лишилися в касі, коли їх найбільше бракувало.'],
      s: 'Другий рівень' },
    { m: 9, by: 'M', t: 'До річного плану бракує 15%. Чорна п’ятниця, мінус 40% на тиждень. Робимо?',
      o: ['Робимо розпродаж', 'Ні. Повертаємося до заявок, які так і не купили', 'Ні. Плану не буде, і я покажу чому'],
      r: [[['I', 'Найкращий тиждень року! Щоправда, тепер усі питають, коли наступна знижка.']],
          [['I', 'Тридцятеро оплатили за повну ціну. Кажуть: «Ми просто чекали, що ви передзвоните».']],
          [['M', 'Неприємно. Але вперше за рік розумію, звідки беруться ці цифри.']]],
      y: ['Розпродаж приніс більше, ніж забрав у грудня.', 'Ці люди вже знали школу й купили за повну ціну. Розпродаж забрав би їх у грудня зі знижкою.', 'Відділ був перевантажений: дзвінки по старій базі забрали б час у нових заявок.'],
      s: 'Чорна п’ятниця' },
    { m: 10, by: 'P', t: 'Ірина зірвалася на команду просто на планірці. Третій місяць без вихідних. Двоє менеджерів збираються піти.',
      o: ['Звільняю її до кінця тижня', 'Говоримо відверто, тиждень відпочинку, план переглядаємо разом', 'Нехай дотягне до Нового року, потім розберемося'],
      r: [[['P', 'Відділ без керівника в найгарячіший місяць. Шукаю заміну.']],
          [['I', 'Дякую. Я й сама не помітила, як дійшла до цього. Повернуся за тиждень.']],
          [['P', 'Двоє таки написали заяви. Ірина теж оновила профіль у LinkedIn.']]],
      y: ['Відділ швидко отримав нового керівника.', 'Тиждень відпочинку коштував кількох відсотків листопада. Звільнення чи мовчання обійшлися б у місяці хаосу.', 'Зміни припали на спокійніший січень.'],
      s: 'Ірина' }
  ];

  var ans = [], shown = 0, prev = null, busy = false, best = null;
  var chat = $('.sc-chat', app), opts = $('.sc-opts', app), cashEl = $('.sc-cash', app), monEl = $('.sc-mon', app), teamEl = $('.sc-team i', app), teamN = $('.sc-team b', app), spark = $('.sc-line', app), res = $('.sc-out', app), wrapRes = $('.sc-res', app);

  /* ---------- каса з крапок: одна крапка = 10 000 грн ---------- */
  var cv = $('canvas', app), N = 1300, F = new Dots(cv, N, { still: still, radius: 46, push: 1800 }), slots, rad, cnt = 0, debt = false, SUN = Dots.rgb('#FFD93B'), HOT = Dots.rgb('#FF5A2B');
  function lay() {
    var W = F.W, H = F.H; rad = Math.max(2.1, Math.min(6.4, Math.sqrt(W * H * .74 / N / 3.46)));
    slots = Dots.heap(N, W, H, rad, function (q) { return W * .5 + Dots.gauss(q) * W * .24; }, 8);
  }
  function pile(k, now) {
    var n = Math.min(N, Math.round(Math.abs(k) / 10)), neg = k < 0, was = cnt, flip = neg !== debt, H = F.H, col = neg ? HOT : SUN;
    F.set(function (i, o) {
      o.c = col; o.r = rad * .92; o.x = slots[i][0];
      if (i < n) { o.y = slots[i][1]; if (i >= was || flip) { o.wait = ((i - (flip ? 0 : was)) % 60) / 160; o.fall = 1; } }
      else if (i < was) { o.y = H + 30; o.fall = 1; o.wait = ((i - n) % 60) / 200; }
      else { o.y = H + 30; o.r = 0; }
    }, now);
    // нові крапки стартують згори
    if (!now) for (var i = 0; i < n; i++) if (i >= was || flip) { F.x[i] = F.tx[i] = slots[i][0]; F.y[i] = F.ty[i] = -14 - (i % 12) * 6; F.r[i] = F.tr[i] = rad * .92; F.vx[i] = F.vy[i] = 0; F.fall[i] = 0; for (var c = 0; c < 3; c++) F.col[i * 4 + c] = col[c]; F.col[i * 4 + 3] = 1; }
    cnt = n; debt = neg; F.wake();
  }

  /* ---------- лінія каси за місяцями ---------- */
  function line(h) {
    var W = 300, H = 74, all = [2000].concat(h.map(function (x) { return x.cash; })), mx = Math.max(4000, Math.max.apply(0, all)), mn = Math.min(0, Math.min.apply(0, all)), X = function (i) { return 6 + i * (W - 12) / 15; }, Y = function (v) { return 6 + (H - 12) * (1 - (v - mn) / (mx - mn)); };
    var s = '<line x1="0" x2="' + W + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>';
    for (var i = 0; i < 16; i++) s += i < all.length ? '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(all[i]).toFixed(1) + '" r="' + (i === all.length - 1 ? 5.5 : 4) + '" fill="' + (all[i] < 0 ? '#FF5A2B' : '#FFD93B') + '"/>' : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(0).toFixed(1) + '" r="2.2" fill="rgba(255,255,255,.35)"/>';
    spark.innerHTML = s;
  }
  function status(cash, mon, team) {
    cashEl.textContent = grn(cash); cashEl.classList.toggle('neg', cash < 0);
    if (mon) monEl.textContent = mon;
    team = Math.max(0, Math.min(100, Math.round(team))); teamEl.style.width = team + '%'; teamN.textContent = team;
  }

  /* ---------- чат ---------- */
  // числа й короткі слова не рвуться між рядками
  function glue(t) { return t.replace(/(\d) (?=\d{3})/g, '$1\u00a0').replace(/(\d) (грн|тис|млн|міс)/g, '$1\u00a0$2').replace(/(^|[\s(«])([а-яіїєА-ЯІЇЄ]{1,2}) /g, '$1$2\u00a0'); }
  function say(by, text, me) {
    var p = d.createElement('div'), who = WHO[by];
    p.className = 'sm' + (me ? ' me' : by === 'sys' ? ' sys' : '');
    if (who) { var b = d.createElement('b'); b.innerHTML = '<i style="background:' + who[2] + '"></i>'; b.appendChild(d.createTextNode(who[0] + ', ' + who[1])); p.appendChild(b); }
    p.appendChild(d.createTextNode(glue(text))); chat.appendChild(p);
    chat.scrollTo({ top: chat.scrollHeight, behavior: still ? 'auto' : 'smooth' });
    return p;
  }
  function typing(by) { var p = say(by, ''); p.classList.add('typing'); p.insertAdjacentHTML('beforeend', '<span><u></u><u></u><u></u></span>'); chat.scrollTo({ top: chat.scrollHeight }); return p; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, still ? 0 : ms); }); }
  async function tell(by, text) { var t = typing(by); await wait(420 + Math.min(900, text.length * 9)); t.remove(); say(by, text); }

  function mood(h, a) {
    var s = 'Каса ' + mln(h.cash) + '. ';
    if (h.load > 1.05) s += 'На менеджера ' + Math.round(h.load * 180) + ' заявок за норми 180: частина людей не дочекалася дзвінка. ';
    if (Math.abs(h.profit) < 15000) s += 'Місяць закрили майже в нуль.';
    else if (h.profit >= 0) s += 'Заробляємо ' + mln(h.profit) + ' на місяць.';
    else s += 'Щомісяця втрачаємо ' + mln(-h.profit) + (h.cash > 0 && h.cash / -h.profit < 9 ? '. За такого темпу грошей вистачить на ' + mth(Math.max(1, Math.round(h.cash / -h.profit))) + '.' : '.');
    return s;
  }

  /* місяці йдуть по одному: каса наповнюється або витікає */
  async function months(to) {
    var full = ans.slice(); while (full.length < 8) full.push([2, 1, 2, 2, 1, 2, 2, 1][full.length]);
    var r = run(full), gapSaid = prev && prev.gap;
    for (; shown < to; shown++) {
      var h = r.hist[shown];
      status(h.cash, M[shown] + (shown > 11 ? ', новий рік' : ''), h.team); line(r.hist.slice(0, shown + 1)); pile(h.cash);
      await wait(620);
      if (!gapSaid && h.cash < 0) { gapSaid = true; say('sys', 'У ' + IN[shown] + ' каса спорожніла. Марта переказала власні гроші, щоб виплатити зарплати.'); await wait(700); }
    }
    prev = { gap: gapSaid }; return r;
  }

  function ask(i) {
    var q = Q[i], full = ans.slice(); while (full.length < 8) full.push([2, 1, 2, 2, 1, 2, 2, 1][full.length]);
    var h = run(full).hist[Math.max(0, shown - 1)];
    return tell(q.by, typeof q.t === 'function' ? q.t(h) : q.t).then(function () {
      opts.innerHTML = '';
      $('.sc-step', app).textContent = 'Рішення ' + (i + 1) + ' з 8';
      q.o.forEach(function (t, k) { var b = d.createElement('button'); b.type = 'button'; b.textContent = glue(t); b.addEventListener('click', function () { choose(i, k); }); opts.appendChild(b); });
      opts.hidden = false; busy = false;
      chat.scrollTo({ top: chat.scrollHeight, behavior: still ? 'auto' : 'smooth' });
    });
  }
  async function choose(i, k) {
    if (busy) return; busy = true; opts.hidden = true; opts.innerHTML = '';
    ans[i] = k; say('me', Q[i].o[k], true); ev('sim_d' + (i + 1) + '_' + k);
    for (var j = 0; j < Q[i].r[k].length; j++) await tell(Q[i].r[k][j][0], Q[i].r[k][j][1]);
    var next = i + 1 < 8 ? Q[i + 1].m : 15, r = await months(next);
    if (i + 1 < 8) {
      if (next - Q[i].m >= 2) { say('sys', M[next - 1] + ' закрито'); await tell('P', mood(r.hist[next - 1])); }
      await ask(i + 1);
    } else { say('sys', '31 березня. Рік позаду, і його наслідки теж'); await wait(900); finish(r); }
  }

  /* ---------- розбір року: кожне рішення порівнюємо з іншими варіантами за тих самих решти ---------- */
  function analyse(a) {
    var base = run(a).cash;
    return a.map(function (k, i) {
      var v = [0, 1, 2].map(function (x) { var z = a.slice(); z[i] = x; return run(z).cash; }), b = v.indexOf(Math.max.apply(0, v));
      return { i: i, me: k, best: b, lost: v[b] - base, won: base - Math.min.apply(0, v) };
    });
  }
  function top() { if (best) return best; var b = -1e9, a = [], i, z, c; for (i = 0; i < 6561; i++) { z = i; for (c = 0; c < 8; c++) { a[c] = z % 3; z = (z / 3) | 0; } var r = run(a).cash; if (r > b) b = r; } return best = b; }
  function plural(n, f) { return f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2]; }

  function finish(r, shared) {
    var A = analyse(ans), worst = A.slice().sort(function (x, y) { return y.lost - x.lost; })[0], good = A.slice().sort(function (x, y) { return y.won - x.won; }).filter(function (x) { return x.me === x.best; })[0], hits = A.filter(function (x) { return x.me === x.best; }).length, T = top(), dec = r.hist[11].rev / r.hist[0].rev, link = 'https://koniev.com.ua/symuliator/?r=' + ans.join('');
    var h = r.cash < 0 ? 'Рік закінчився боргом' : r.cash < 2000 ? 'Компанія вижила, але схудла' : r.cash < 6000 ? 'Каса росте' : r.cash < 10500 ? 'Сильний рік' : 'Майже найкращий можливий рік';
    var html = '<h2 tabindex="-1">' + (shared ? 'Чийсь рік у кріслі CEO' : h) + '</h2>' +
      '<div class="rs"><div class="rs-m"><p class="num' + (r.cash < 0 ? ' neg' : '') + '">' + mln(r.cash) + '</p><p>' + (r.cash < 0 ? 'борг перед засновницею 31 березня' : 'на рахунку 31 березня') + '. Найкращий можливий рік у цій моделі дає ' + mln(T) + '.</p></div>' +
      '<ul class="rs-f"><li><b>' + (r.gap ? 'у ' + IN[r.gap - 1] : 'не було') + '</b>касовий розрив</li><li><b>' + (dec >= 1 ? '+' : '−') + Math.abs(Math.round((dec - 1) * 100)) + '%</b>виручка грудня до січня</li><li><b>' + Math.round(r.team) + ' зі 100</b>настрій команди</li></ul></div>';
    html += '<div class="rw">';
    if (worst.lost > 60) html += '<article class="rw-bad"><p class="k">Найдорожче рішення</p><h3>«' + glue(Q[worst.i].o[worst.me]) + '»</h3><p class="num">−' + mln(worst.lost) + '</p><p>За решти ваших рішень більше дало б «' + glue(Q[worst.i].o[worst.best]) + '». ' + glue(Q[worst.i].y[worst.best]) + '</p></article>';
    if (good) html += '<article class="rw-good"><p class="k">Найвдаліше рішення</p><h3>«' + glue(Q[good.i].o[good.me]) + '»</h3><p class="num">+' + mln(good.won) + '</p><p>Стільки ви виграли порівняно з найслабшим варіантом. ' + glue(Q[good.i].y[good.best]) + '</p></article>';
    html += '</div><h3 class="rt-h">Усі вісім рішень</h3><p class="rt-p">' + (hits === 8 ? 'Усі вісім збіглися з найкращими для вашого шляху.' : hits + ' ' + plural(hits, ['рішення', 'рішення', 'рішень']) + ' із восьми ' + plural(hits, ['збіглося', 'збіглися', 'збіглися']) + ' з найкращими для вашого шляху. Сума поруч показує, скільки додав би інший вибір за тих самих решти.') + '</p><ol class="rt">';
    A.forEach(function (x) { html += '<li class="' + (x.lost > 60 ? 'no' : 'ok') + '"><i></i><div><b>' + Q[x.i].s + '</b><span>' + glue(Q[x.i].o[x.me]) + '</span></div><em>' + (x.lost > 60 ? '+' + mln(x.lost) : 'влучно') + '</em></li>'; });
    html += '</ol><div class="acts">' + (shared ? '<a class="btn btn-d" href="/symuliator/">Прожити свій рік</a>' : '<a class="btn btn-tg" data-res-tg data-ev="sim_result_tg" rel="noopener" href="https://t.me/konevkonev?text=' + encodeURIComponent('Добрий день, Нікіто! Мій рік у симуляторі: ' + mln(r.cash).replace(/\u00a0/g, ' ') + '. ' + link + ' Хочу розібрати, як це у моєму бізнесі: ') + '">Обговорити з&nbsp;Нікітою</a>') +
      '<button class="btn btn-line" type="button" data-share>Скопіювати результат</button><a class="lnk" href="/symuliator/" data-again>Почати спочатку</a></div>' +
      '<p class="fine">Модель навчальна: коефіцієнти підібрані так, щоб показати зв’язки між рішеннями. Ваш бізнес рахуємо на ваших даних.</p>';
    res.innerHTML = html; wrapRes.hidden = false; app.classList.add('over'); d.documentElement.classList.remove('playing');
    $('[data-share]', res).addEventListener('click', function () { var b = this, t = 'Мій рік у кріслі CEO: ' + mln(r.cash).replace(/\u00a0/g, ' ') + ' на рахунку, ' + hits + ' ' + plural(hits, ['рішення', 'рішення', 'рішень']) + ' із 8 найкращі. Спробуйте свій: ' + link; try { navigator.clipboard.writeText(t).then(function () { b.textContent = 'Скопійовано'; setTimeout(function () { b.textContent = 'Скопіювати результат'; }, 1800); }); } catch (e) { } ev('sim_share'); });
    if (!shared) { ev('sim_done'); ev(r.cash < 0 ? 'sim_debt' : r.cash > 6000 ? 'sim_strong' : 'sim_ok'); }
    var t = $('h2', res); t.focus({ preventScroll: true }); w.scrollTo({ top: wrapRes.getBoundingClientRect().top + w.pageYOffset - 10, behavior: still ? 'auto' : 'smooth' });
  }

  /* ---------- старт ---------- */
  lay(); line([]); status(2000, 'Січень', 60);
  F.watch(cv); F.hover($('.sc-pile', app));
  w.addEventListener('resize', function () { setTimeout(function () { if (F.size()) { lay(); pile(cnt * 10 * (debt ? -1 : 1), true); } }, 160); });
  var p = new URLSearchParams(w.location.search), rr = p.get('r'), a0 = p.get('a');
  function begin(first) {
    app.classList.add('on'); d.documentElement.classList.add('playing'); chat.innerHTML = ''; pile(2000);
    say('sys', 'Ваш перший день. Онлайн-школа, 40 людей, 10 менеджерів, 1 600 заявок і 132 продажі на місяць, середній чек 24 000 грн.');
    ev('sim_begin');
    if (first === null) { busy = true; setTimeout(function () { ask(0); }, still ? 0 : 900); return; }
    say('M', Q[0].t); busy = false; choose(0, first);
  }
  if (rr && /^[0-2]{8}$/.test(rr)) { ans = rr.split('').map(Number); var R = run(ans); app.classList.add('on'); shown = 15; line(R.hist); status(R.cash, '31 березня', R.team); pile(R.cash, true); chat.innerHTML = ''; Q.forEach(function (q, i) { say(q.by, typeof q.t === 'function' ? q.t(R.hist[3]) : q.t); say('me', q.o[ans[i]], true); }); finish(R, true); }
  else begin(/^[0-2]$/.test(a0 || '') ? +a0 : null);
  w.__sim = { run: run, choose: choose, Q: Q, analyse: analyse };
})();
