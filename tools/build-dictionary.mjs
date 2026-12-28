#!/usr/bin/env node
// Статичні сторінки словника «Мова бізнесу» для пошукових систем.
//
// Джерело даних — business/index.html (квіз і словник однією сторінкою).
// Скрипт читає з неї статті, теми й запитання і збирає:
//   business/<slug>/index.html      окрема сторінка кожної статті
//   business/dictionary/index.html  покажчик усіх статей
//   business/dictionary.css, .js    спільні стилі й код цих сторінок
//   sitemap.xml                     карта сайту
// а також дописує в business/index.html посилання на покажчик, опис і розмітку.
//
// Запуск із кореня репозиторію після кожної зміни business/index.html:
//   node tools/build-dictionary.mjs [РРРР-ММ-ДД]
// Адреси статей зберігаються в tools/dictionary-manifest.json і не змінюються,
// навіть якщо статтю перейменовано.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { writeSitemap } from './sitemap.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://koniev.com.ua';
const BASE = '/business/';
const DICT = BASE + 'dictionary/';
const TODAY = process.argv[2] || new Date().toISOString().slice(0, 10);
const AUTHOR = { name: 'Нікіта Конєв', url: 'https://www.linkedin.com/in/nikita-koniev-7ba4ba2a9/' };
const BRAND = 'Мова бізнесу';
const RESERVED = new Set(['dictionary', 'index', 'favicon', 'og', 'quiz']);

const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
// Адреси сторінки консалтингу і групи: один файл на всі скрипти, щоб перенесення на корінь домену не потребувало правок тут.
const CFG = JSON.parse(read('tools/site.json'));
const HOME = CFG.consulting, CLUB = CFG.club;
const HOME_SRC = HOME === '/' ? 'index.html' : HOME.replace(/^\/|\/$/g, '') + '/index.html';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ld = o => JSON.stringify(o).replace(/</g, '\\u003c');
const sha = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
const pl = (n, f) => f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2];
const firstSentence = t => t.w.split('. ')[0].replace(/\.$/, '') + '.';

/* ── дані зі сторінки квізу ── */
let spa = read('business/index.html');
const scripts = [...spa.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const js = scripts.find(s => s.includes('const TERMS='));
if (!js) throw new Error('У business/index.html не знайдено даних словника (const TERMS=)');
const cut = js.indexOf('const $=s=>document.querySelector');
if (cut < 0) throw new Error('Не знайдено межу між даними й кодом сторінки');
const ctx = vm.createContext({});
vm.runInContext(js.slice(0, cut) + '\n;globalThis.__out={ZONES,QUIZ,TERMS,TOPICS,PER};', ctx, { timeout: 5000 });
const { ZONES, QUIZ, TERMS, TOPICS, PER } = JSON.parse(JSON.stringify(ctx.__out));
const ZK = Object.keys(ZONES);
const T = Object.fromEntries(TERMS.map(t => [t.id, t]));
TOPICS.forEach((tp, i) => tp.t.forEach(id => { if (!T[id]) throw new Error('Тема посилається на невідому статтю: ' + id); T[id].tp = i; }));
TERMS.forEach(t => { if (t.tp === undefined) throw new Error('Стаття без теми: ' + t.id); });
const ORDER = TOPICS.flatMap(tp => tp.t);
const QUIZ_LEN = PER * ZK.length;

const webSite = { '@type': 'WebSite', '@id': SITE + BASE + '#site', name: BRAND, url: SITE + BASE, inLanguage: 'uk' };
const person = { '@type': 'Person', '@id': SITE + '/#nikita', name: AUTHOR.name, url: SITE + HOME, sameAs: [AUTHOR.url] };
const termSet = { '@type': 'DefinedTermSet', '@id': SITE + DICT + '#set', name: `${BRAND}: словник для керівників`, url: SITE + DICT, inLanguage: 'uk' };


/* ── сторінка квізу: посилання на покажчик, опис, розмітка ── */
const n = TERMS.length;
const spaDesc = `Квіз для керівників на 6 хвилин і словник бізнес-термінів: ${n} ${pl(n, ['стаття', 'статті', 'статей'])} про метрики, поняття й посади з прикладами на цифрах і типовими помилками.`;
spa = spa.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(spaDesc)}">`);
if (!spa.includes(`href="${DICT}"`)) spa = spa.replace('<a href="https://www.linkedin.com/in/', `<a href="${DICT}">усі статті словника</a> · <a href="https://www.linkedin.com/in/`);
// Посилання на сторінку консалтингу стоїть першим у переліку автора.
if (!spa.includes('data-ev="main_click_footer"')) spa = spa.replace('Зібрав Нікіта Конєв: <a ', 'Зібрав Нікіта Конєв: <a href="/main/" data-ev="main_click_footer">консалтинг для власників і CEO</a> · <a ');
if (!spa.includes('data-ev="main_click_footer"')) throw new Error('Не вдалося додати посилання на консалтинг у футер business/index.html');
// Результат квізу: спершу діагностика й аудит, далі група; набір у групу до 31 грудня.
spa = spa.replace(/Date\.now\(\)<Date\.parse\("2026-12-\d\dT22:00:00Z"\)\?" Набір у першу групу до \d\d грудня\.":""/, 'Date.now()<Date.parse("2026-12-31T22:00:00Z")?" Набір у першу групу до 31 грудня.":""');
if (!spa.includes('data-ev="diag_click_result"')) {
  const mark = '<section class="club" id="club">';
  if (!spa.includes(mark)) throw new Error('У business/index.html не знайдено блок групи на екрані результату');
  spa = spa.replace(mark, '<section class="club"><span class="kicker">Якщо за поняттями стоїть задача</span><h3>Порахуйте свої цифри</h3><p>Квіз перевіряє поняття. Що відбувається з вашими заявками, покупками й витратами, покаже діагностика: п’ять хвилин, без реєстрації. Якщо цифри не сходяться, розберу їх в аудиті.</p><div class="row"><a class="btn acc" href="/diagnostyka/" data-ev="diag_click_result">Діагностика бізнесу</a><a class="btn ghost" href="/audyt-biznesu/" data-ev="audit_click_result">Як проходить аудит</a></div></section>\\n  ' + mark);
}
// У футері спершу аудит і консалтинг, решта проєктів другим рядком.
if (!spa.includes('href="/audyt-biznesu/"')) spa = spa.replace('Зібрав Нікіта Конєв: <a href="/main/" data-ev="main_click_footer">консалтинг для власників і CEO</a> · ', '<b>Нікіта Конєв:</b> <a href="/audyt-biznesu/" data-ev="audit_click_footer">аудит бізнесу</a> і <a href="/main/" data-ev="main_click_footer">консалтинг для власників і CEO</a>.<br>Ще від автора: ');
if (!spa.includes('href="/audyt-biznesu/"')) throw new Error('Не вдалося оновити футер business/index.html');
// Адреси консалтингу і групи у футері й на екрані результату завжди відповідають tools/site.json.
spa = spa.replace(/<a href="[^"]*" data-ev="main_click_footer">/, `<a href="${HOME}" data-ev="main_click_footer">`);
spa = spa.replace(/<a href="[^"]*"((?: target="_blank")?(?: rel="noopener")?) data-ev="club_click_footer">/, `<a href="${SITE}${CLUB}?utm_source=kviz&utm_medium=footer"$1 data-ev="club_click_footer">`);
spa = spa.replace(/const CLUB="[^"]*";/, `const CLUB="${SITE}${CLUB}";`);
if (!spa.includes(`const CLUB="${SITE}${CLUB}";`) || !spa.includes(`href="${SITE}${CLUB}?utm_source=kviz&utm_medium=footer"`)) throw new Error('Не вдалося оновити адресу групи в business/index.html');
if (!spa.includes(`href="${BASE}komanda/"`)) spa = spa.replace(`<a href="${DICT}">усі статті словника</a>`, `<a href="${DICT}">усі статті словника</a> · <a href="${BASE}komanda/">командний квіз</a>`);
const spaLd = `<!--seo--><script type="application/ld+json">${ld({ '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebPage', '@id': SITE + BASE, url: SITE + BASE, name: `${BRAND}: квіз і словник для керівників`, description: spaDesc, inLanguage: 'uk', isPartOf: { '@id': webSite['@id'] }, author: { '@id': person['@id'] }, hasPart: { '@id': termSet['@id'] } },
  webSite, termSet, person] })}</script><!--/seo-->`;
spa = /<!--seo-->[\s\S]*?<!--\/seo-->/.test(spa) ? spa.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, spaLd) : spa.replace('</head>', spaLd + '\n</head>');
if (!spa.includes(`href="${DICT}"`)) throw new Error('Не вдалося додати посилання на покажчик у футер business/index.html');
// Зміст головного екрана для пошукових систем, які не виконують JavaScript. У браузері його одразу замінює квіз,
// тому з увімкненим JavaScript блок схований; main тримає висоту, щоб футер не стрибав під час завантаження.
const ui = js.slice(cut), leadTxt = (ui.match(/<p class="lead">([^<`$]+)<\/p>/) || [])[1], noteTxt = (ui.match(/<div class="note">([^<`$]+)<\/div>/) || [])[1];
if (leadTxt && noteTxt) {
  const fallback = `<!--static--><div class="nojs"><h1>${QUIZ_LEN} запитань із роботи керівника <em>і словник до них</em></h1><p class="lead">${leadTxt}</p><div class="note">${noteTxt}</div><p><a href="${DICT}">Словник: ${TERMS.length} ${pl(TERMS.length, ['стаття', 'статті', 'статей'])}</a></p><ul class="zones">${ZK.map((z, i) => `<li><span class="num">${i + 1}</span><a href="${DICT}#z-${z}"><b>${esc(ZONES[z])}</b></a></li>`).join('')}</ul></div><!--/static-->`;
  spa = /<!--static-->[\s\S]*?<!--\/static-->/.test(spa) ? spa.replace(/<!--static-->[\s\S]*?<!--\/static-->/, fallback) : spa.replace('<div class="wrap" id="app"></div>', `<div class="wrap" id="app">${fallback}</div>`);
  if (!spa.includes('/*seo*/')) spa = spa.replace('</style>', '/*seo*/.js .nojs{display:none}main{min-height:100vh}/*/seo*/\n</style>');
  if (!spa.includes('<!--js-->')) spa = spa.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<!--js--><script>document.documentElement.className="js"</script>');
}
/* ── спільний вигляд із головною: шрифт і кольори беруться зі сторінки консалтингу ── */
const mainCss = (read(HOME_SRC).match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
const fontFace = (mainCss.match(/@font-face\{[^}]*\}/) || [''])[0];
const tok = name => { const m = mainCss.match(new RegExp('--' + name + ':(#[0-9A-Fa-f]{3,8})')); if (!m) throw new Error('На головній немає кольору --' + name); return m[1]; };
if (!fontFace) throw new Error('На головній не знайдено @font-face');
const themeCss = `/*theme*/
${fontFace}
:root{color-scheme:dark;--paper:${tok('ground')};--card:${tok('raise')};--ink:${tok('paper')};--ink2:${tok('fog')};--line:#3A3D6B;--acc:${tok('clay-hi')};--green:${tok('sun')};--okbg:#2A3A9A;--nobg:#6A2A1C;--serif:"Fixel","Segoe UI",system-ui,sans-serif;--body:"Fixel","Segoe UI",system-ui,sans-serif}
body{line-height:1.5;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
header.top{background:rgba(20,21,43,.94)}
h1,h2,h3,.q,.brand,.th,.tq legend{font-stretch:87.5%;letter-spacing:-.018em}
h1,.brand{font-weight:800}
h1 em,em,i{font-style:normal}
h1 em{font-weight:inherit;color:inherit}
.kicker,.st .sn,dt,.sib h2{font:640 15px/1.3 var(--body);letter-spacing:0;text-transform:none}
.q,.tq legend{font-weight:760}
.card{border:0;border-radius:24px}
.opt,.topt span,.tin,.tbars li,.tcode{border-radius:16px}
.opt.ok,.tbars li.ok,.topt input:checked+span{border-color:#8FA2FF}
.topt input:checked+span{box-shadow:inset 0 0 0 1px #8FA2FF}
.btn{color:${tok('navy')};font-weight:700}
.btn.ghost,.club .btn.ghost{background:transparent;color:var(--ink);border-color:rgba(243,245,251,.4)}
.btn.acc{background:${tok('clay')};border-color:${tok('clay')};color:${tok('ground')}}
footer b{color:var(--ink)}
::selection{background:${tok('sun')};color:${tok('navy')}}
/*/theme*/`;
const fontPreload = '<link rel="preload" href="/main/fixel.woff2" as="font" type="font/woff2" crossorigin>';
spa = spa.replace(/<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*/g, '').replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/g, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]+>\s*/g, '');
if (!spa.includes(fontPreload)) spa = spa.replace('<style>', fontPreload + '\n<meta name="theme-color" content="' + tok('ground') + '">\n<style>');
spa = spa.replace(/\/\*theme\*\/[\s\S]*?\/\*\/theme\*\/\n?/, '').replace('</style>', themeCss + '\n</style>');

const clarity = (spa.match(/<script>\(function\(c,l,a,r,i,t,y\)[\s\S]*?<\/script>/) || [''])[0];
const fonts = fontPreload + '\n<meta name="theme-color" content="' + tok('ground') + '">';
const css = (spa.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1].replace(/\/\*theme\*\/[\s\S]*?\/\*\/theme\*\/\n?/, '');
const footerInner = (spa.match(/<footer><div class="wrap">([\s\S]*?)<\/div><\/footer>/) || [, ''])[1];
if (!css || !footerInner) throw new Error('Не знайдено стилі або футер у business/index.html');

/* ── адреси статей ── */
const MAP = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia' };
const START = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };
function translit(s) {
  let out = '', start = true;
  for (const ch of s.toLowerCase().replace(/зг/g, 'zgh')) {
    if (/[a-z0-9]/.test(ch)) { out += ch; start = false; }
    else if (ch in MAP) { out += (start && START[ch]) || MAP[ch]; start = false; }
    else if ("'ʼ’".includes(ch)) { /* апостроф зникає */ }
    else { out += '-'; start = true; }
  }
  return out.replace(/-+/g, '-').replace(/^-|-$/g, '');
}
const manifestPath = 'tools/dictionary-manifest.json';
const manifest = fs.existsSync(path.join(ROOT, manifestPath)) ? JSON.parse(read(manifestPath)) : { terms: {}, pages: {} };
const taken = new Set([...RESERVED, ...Object.values(manifest.terms).map(m => m.slug)]);
const short = t => { const p = t.n.split(', '); return p.length > 1 && /^[A-Za-z0-9\/&\- ]+$/.test(p[0]) && /[а-яіїєґ]/i.test(p.slice(1).join(' ')) ? translit(p[0]) : null; };
const claim = (t, s) => { if (!s || taken.has(s)) return false; taken.add(s); manifest.terms[t.id] = { slug: s }; return true; };
const fresh = TERMS.filter(t => !manifest.terms[t.id]);
fresh.filter(t => !short(t)).forEach(t => { if (!claim(t, translit(t.n)) && !claim(t, translit(t.n) + '-' + t.id)) throw new Error('Не вдалося дати адресу: ' + t.id); });
fresh.filter(t => short(t)).forEach(t => { if (!claim(t, short(t)) && !claim(t, translit(t.n)) && !claim(t, translit(t.n) + '-' + t.id)) throw new Error('Не вдалося дати адресу: ' + t.id); });
const slug = id => manifest.terms[id].slug;
const href = id => BASE + slug(id) + '/';

/* ── розгорнуті статті й власні заголовки ── */
// tools/dictionary-titles.json: власні title, description і підпис першого рядка («Хто це») за адресою статті.
// tools/dictionary-deep/<адреса статті>.md: розгорнутий текст, який стоїть під коротким визначенням.
// Розмітка в .md: «## заголовок», абзаци, списки «- » і «1. », таблиці «| а | б |» (перший рядок — шапка),
// **жирний**, посилання [текст](term:адреса-статті) на статтю словника і [текст](/шлях/) на сторінку сайту.
// Невідома адреса в посиланні зупиняє збирання: так у текстах не лишається битих посилань.
const SLUG2ID = Object.fromEntries(TERMS.map(t => [slug(t.id), t.id]));
const TITLES = fs.existsSync(path.join(ROOT, 'tools/dictionary-titles.json')) ? JSON.parse(read('tools/dictionary-titles.json')) : {};
for (const [k, v] of Object.entries(TITLES)) {
  if (!SLUG2ID[k]) throw new Error('dictionary-titles.json: немає статті з адресою ' + k);
  if (v.title && v.title.length > 75) throw new Error(`dictionary-titles.json: title довший за 75 знаків (${k})`);
  if (v.desc && v.desc.length > 170) throw new Error(`dictionary-titles.json: description довший за 170 знаків (${k})`);
}
function deepHtml(src, self) {
  const inline = s => esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, to) => {
      if (to.startsWith('term:')) {
        const sl = to.slice(5);
        if (!SLUG2ID[sl]) throw new Error(`dictionary-deep/${self}.md: немає статті ${sl}`);
        if (sl === self) throw new Error(`dictionary-deep/${self}.md: стаття посилається сама на себе`);
        return `<a href="${BASE}${sl}/">${text}</a>`;
      }
      if (to.startsWith('/')) {
        if (!fs.existsSync(path.join(ROOT, to.split('#')[0], 'index.html'))) throw new Error(`dictionary-deep/${self}.md: немає сторінки ${to}`);
        return `<a href="${to}" data-ev="term_deep_link">${text}</a>`;
      }
      throw new Error(`dictionary-deep/${self}.md: незрозуміле посилання ${to}`);
    })
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const out = []; let para = [], list = null, table = null;
  const flush = () => {
    if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; }
    if (list) { out.push(`<${list.tag}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; }
    if (table) {
      const [headRow, ...rows] = table;
      if (rows.some(r => r.length !== headRow.length)) throw new Error(`dictionary-deep/${self}.md: у таблиці різна кількість колонок`);
      out.push(`<div class="tw"><table><thead><tr>${headRow.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      table = null;
    }
  };
  for (const raw of src.split('\n')) {
    const line = raw.trim(); let m;
    if (!line) flush();
    else if ((m = line.match(/^## (.+)/))) { flush(); out.push(`<h2>${inline(m[1])}</h2>`); }
    else if ((m = line.match(/^- (.+)/))) { if (!list || list.tag !== 'ul') { flush(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); }
    else if ((m = line.match(/^\d+\. (.+)/))) { if (!list || list.tag !== 'ol') { flush(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); }
    else if (line.startsWith('|')) { if (!table) { flush(); table = []; } table.push(line.replace(/^\||\|$/g, '').split('|').map(c => c.trim())); }
    else { if (list || table) flush(); para.push(line); }
  }
  flush();
  return out.join('\n');
}
/* ── опис сторінки для пошуку, якщо власного немає ── */
// Опис починається з назви статті та її англійського відповідника: саме ці слова людина набирає в пошуку
// («cco це», «batna це», «ansoff matrix»), і пошуковик виділяє їх у фрагменті. Статті про пару понять, де визначення
// саме починається з першого з них («Burn rate показує…», «Стратегія каже…»), лишаються як є.
const sentence1 = s => (s.match(/^.*?[.!?](?=\s|$)/) || [s])[0];
function autoDesc(t) {
  const MAX = 170, tail = ` ${t.k ? 'Кейс' : 'Приклад'}, як це застосовують у роботі, і типова помилка.`;
  const fit = list => list.find(s => s.length <= MAX);
  const words = s => s.toLowerCase().split(/[^a-zа-яіїєґ0-9'’-]+/i).filter(Boolean);
  const own = new Set(words(t.n).filter(w => w.length > 2));
  const old = () => fit([t.w + tail, t.w]) || t.w.slice(0, 160).replace(/\s+\S*$/, '') + '…';
  if (/\s[ій]\s/.test(t.n) && own.has(words(t.w)[0])) return old();
  // Перше слово визначення стає малим, якщо це не абревіатура й не латинка.
  const first = t.w.split(/\s/)[0], keep = /[A-Za-z0-9]/.test(first) || /[А-ЯІЇЄҐ].*[А-ЯІЇЄҐ]/.test(first);
  const body = keep ? t.w : t.w[0].toLowerCase() + t.w.slice(1), one = sentence1(body);
  const sep = (sentence1(body).includes(':') ? ' — ' : ': ');
  // Відповідник у дужках: повний; якщо не вміщується, лише абревіатура, з якої він починається (IVR, ZOPA); далі без нього.
  const en = (t.e || '').split(', ').filter(p => p.toLowerCase() !== t.n.toLowerCase());
  const named = [...new Set([en.join(', '), /^[A-Z0-9\/&-]{2,8}$/.test(en[0] || '') ? en[0] : ''].filter(Boolean))].map(e => `${t.n} (${e})`);
  const both = (p, s) => [p + sep + s + tail, p + sep + s];
  return fit([
    ...named.flatMap(p => both(p, body)),
    // Одного першого речення досить, якщо воно змістовне; інакше краще повне визначення без дужок.
    ...(one !== body && one.length >= 60 ? named.flatMap(p => both(p, one)) : []),
    ...both(t.n, body),
    ...[...named, t.n].flatMap(p => both(p, one)),
  ]) || old();
}

/* ── де поняття розібрано на цифрах ── */
// tools/dictionary-links.json: для статті до двох сторінок сайту, де з цим поняттям працюють: розбір на цифрах, формат роботи,
// інструмент, а для статей про посади вакансії цієї ролі. Назву картки скрипт бере із заголовка самої сторінки, підпис розбору
// з переліку на /rozbory/, тому спершу збирають сторінки (python3 tools/pages/build.py), а потім словник.
// Невідома стаття чи сторінка зупиняє збирання.
const LINKS = fs.existsSync(path.join(ROOT, 'tools/dictionary-links.json')) ? JSON.parse(read('tools/dictionary-links.json')) : { pages: {}, terms: {} };
const plain = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const rozIndex = fs.existsSync(path.join(ROOT, 'rozbory/index.html')) ? read('rozbory/index.html') : '';
const CARD = {};
// Розбори й сторінки вакансій мають спільний підпис, тому в файлі їх окремо не описують.
const KIND = [
  { re: /^\/rozbory\/[^/]+\/$/, kicker: 'Розбір на цифрах', ev: 'term_case', note: to => (rozIndex.match(new RegExp(`<a href="${to}">[\\s\\S]*?<em>([\\s\\S]*?)</em>`)) || [])[1] },
  { re: /^\/rynok\/(?:[^/]+\/)?$/, kicker: 'Ринок керівних вакансій', ev: 'term_vacancies', note: () => 'Відкриті оголошення із чотирьох сайтів, зібрані в один перелік.' },
];
const card = to => {
  if (CARD[to]) return CARD[to];
  const file = path.join(ROOT, to, 'index.html'), cfg = LINKS.pages[to] || {}, kind = KIND.find(k => k.re.test(to)) || {};
  if (!to.startsWith('/') || !to.endsWith('/') || !fs.existsSync(file)) throw new Error('dictionary-links.json: немає сторінки ' + to);
  const h1 = (fs.readFileSync(file, 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1];
  const note = cfg.note || (kind.note && kind.note(to));
  if (!h1 || !note) throw new Error('dictionary-links.json: для сторінки ' + to + ' немає заголовка або підпису (note)');
  return (CARD[to] = { to, title: cfg.title || plain(h1), note: plain(note), kicker: cfg.kicker || kind.kicker || 'На сайті', ev: cfg.ev || kind.ev || 'term_more' });
};
for (const [k, list] of Object.entries(LINKS.terms)) {
  if (!SLUG2ID[k]) throw new Error('dictionary-links.json: немає статті з адресою ' + k);
  if (!Array.isArray(list) || !list.length || list.length > 2 || new Set(list).size !== list.length) throw new Error(`dictionary-links.json: у статті ${k} має бути одна або дві різні сторінки`);
  list.forEach(card);
}
for (const to of Object.keys(LINKS.pages)) if (!Object.values(LINKS.terms).some(l => l.includes(to))) throw new Error('dictionary-links.json: на сторінку ' + to + ' не посилається жодна стаття');
const casesHtml = sl => {
  const list = (LINKS.terms[sl] || []).map(card);
  return list.length ? `
<aside class="case${list.length > 1 ? ' two' : ''}" aria-label="Пов’язані сторінки сайту">${list.map(c => `<a href="${c.to}" data-ev="${c.ev}"><span class="kicker">${esc(c.kicker)}</span><b>${c.title}</b><span>${c.note}</span></a>`).join('')}</aside>` : '';
};

const DEEP = {};
const DEEP_DIR = path.join(ROOT, 'tools/dictionary-deep');
if (fs.existsSync(DEEP_DIR)) for (const f of fs.readdirSync(DEEP_DIR).filter(f => f.endsWith('.md')).sort()) {
  const sl = f.slice(0, -3);
  if (!SLUG2ID[sl]) throw new Error('dictionary-deep: немає статті з адресою ' + sl);
  DEEP[sl] = deepHtml(fs.readFileSync(path.join(DEEP_DIR, f), 'utf8'), sl);
}

/* ── запитання квізу до статті ── */
const qFor = id => {
  const c = QUIZ.map((q, i) => ({ q, i })).filter(x => x.q.t.includes(id));
  if (!c.length) return null;
  c.sort((a, b) => (b.q.t[0] === id) - (a.q.t[0] === id) || (b.q.d ? 1 : 0) - (a.q.d ? 1 : 0) || a.i - b.i);
  return c[0].q;
};
// Порядок варіантів сталий для статті, але правильний не завжди перший.
const shuffled = (arr, seed) => {
  let h = parseInt(sha(seed).slice(0, 8), 16);
  const a = arr.map((v, i) => [v, i]);
  for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/* ── спільні частини сторінок ── */
const head = ({ title, desc, url, ogTitle, ogDesc, graph }) => `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="${BASE}favicon.svg">
<meta property="og:type" content="article">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="${BRAND}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(ogDesc)}">
<meta property="og:image" content="${SITE}${BASE}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld({ '@context': 'https://schema.org', '@graph': graph })}</script>
${clarity}
${fonts}
<link rel="stylesheet" href="${BASE}dictionary.css">
</head>`;
const top = `<header class="top"><div class="wrap">
  <a class="brand" href="${BASE}">${BRAND}<b>.</b></a>
  <a class="tab" href="${BASE}" data-ev="term_nav_quiz">Квіз</a>
  <a class="tab" href="${DICT}" aria-current="page">Словник</a>
</div></header>`;
const footer = `<footer><div class="wrap">${footerInner}</div></footer>
<script src="${BASE}dictionary.js" defer></script>`;
/* ── сторінка статті ── */
function termPage(t, lastmod) {
  const tp = TOPICS[t.tp], i = ORDER.indexOf(t.id), prev = T[ORDER[i - 1]], next = T[ORDER[i + 1]], sib = tp.t.filter(x => x !== t.id).map(x => T[x]);
  const url = SITE + href(t.id), ex = t.k ? 'кейс' : 'приклад';
  const own = TITLES[slug(t.id)] || {}, deep = DEEP[slug(t.id)];
  const base = own.title || (t.n.includes(':') ? `${t.n} — що це, ${ex} і типова помилка` : `${t.n}: що це, ${ex} і типова помилка`);
  const title = (base + ' · ' + BRAND).length <= 70 ? base + ' · ' + BRAND : base;
  const desc = own.desc || autoDesc(t);
  const q = qFor(t.id);
  const graph = [
    { '@type': 'WebPage', '@id': url, url, name: base, description: desc, inLanguage: 'uk', isPartOf: { '@id': webSite['@id'] }, author: { '@id': person['@id'] }, dateModified: lastmod, mainEntity: { '@id': url + '#term' }, breadcrumb: { '@id': url + '#crumbs' } },
    Object.assign({ '@type': 'DefinedTerm', '@id': url + '#term', name: t.n, description: t.w, url, inDefinedTermSet: { '@id': termSet['@id'] } }, t.e ? { alternateName: t.e } : {}),
    { '@type': 'BreadcrumbList', '@id': url + '#crumbs', itemListElement: [[BRAND, SITE + BASE], ['Словник', SITE + DICT], [ZONES[t.z], SITE + DICT + '#z-' + t.z], [t.n]].map(([name, item], k) => Object.assign({ '@type': 'ListItem', position: k + 1, name }, item ? { item } : {})) },
    webSite, termSet, person,
  ];
  const quiz = q ? `
<section class="selfq" aria-labelledby="sq">
  <span class="kicker" id="sq">${q.d ? 'Запитання з квізу' : 'Ситуація з квізу'}</span>
  <p class="q">${esc(q.q)}</p>
  <div class="opts">${shuffled(q.a, t.id).map(([a, k]) => `<button class="opt" type="button"${k === 0 ? ' data-ok' : ''}>${esc(a)}</button>`).join('')}</div>
  <div class="card why" hidden aria-live="polite"><div class="v"></div><p>${esc(q.w)}</p>${q.t.filter(x => x !== t.id).length ? `
  <div class="small">У словнику:</div><div class="links">${q.t.filter(x => x !== t.id).map(x => `<a class="chip" href="${href(x)}">${esc(T[x].n)}</a>`).join('')}</div>` : ''}
  <div class="row"><a class="btn" href="${BASE}" data-ev="term_cta_quiz_after">Пройти квіз: ${QUIZ_LEN} ${pl(QUIZ_LEN, ['запитання', 'запитання', 'запитань'])}, 6 хвилин</a></div></div>
</section>` : '';
  return `${head({ title, desc, url, ogTitle: base, ogDesc: own.desc || t.w, graph })}
<body data-term="${esc(t.id)}">
${top}
<main><div class="wrap">
<article>
  <nav class="crumbs" aria-label="Шлях"><a href="${DICT}">Словник</a> / <a href="${DICT}#z-${t.z}">${esc(ZONES[t.z])}</a> / ${esc(tp.n)}</nav>
  <h1 class="th">${esc(t.n)}</h1>${t.e ? `<p class="en">${esc(t.e)}</p>` : ''}
  <dl><div class="lead1"><dt>${esc(own.what || 'Що це')}</dt><dd>${esc(t.w)}</dd></div>
  <div><dt>${t.k ? 'Кейс' : 'Приклад'}</dt><dd>${esc(t.x)}</dd></div>
  <div><dt>У роботі</dt><dd>${esc(t.j)}</dd></div>
  <div><dt>Типова помилка</dt><dd>${esc(t.m)}</dd></div>
  ${t.s ? `<div><dt>Джерело</dt><dd class="small">${t.s[1] ? `<a href="${esc(t.s[1])}" target="_blank" rel="noopener">${esc(t.s[0])}</a>` : esc(t.s[0])}</dd></div>` : ''}</dl>${deep ? `
  <div class="deep">
${deep}
  </div>` : ''}
</article>${casesHtml(slug(t.id))}${quiz}
${sib.length ? `<section class="sib"><h2>Поруч у темі «${esc(tp.n)}»</h2>${sib.map(s => `<a class="hit" href="${href(s.id)}"><b>${esc(s.n)}</b><span>${esc(firstSentence(s))}</span></a>`).join('')}</section>` : ''}
<aside class="author"><span class="small">Автор словника</span><p><b>Нікіта Конєв.</b> Екс-CEO Neoversity, 14 років в EdTech. Консультую власників і CEO: <a href="/audyt-biznesu/" data-ev="term_author_audit">аудит бізнесу</a>, <a href="/audyt-viddilu-prodazhiv/" data-ev="term_author_sales">аудит відділу продажів</a> та <a href="${HOME}" data-ev="term_author_main">інші формати консалтингу</a>. Як поняття зі словника працюють на цифрах, показують <a href="/rozbory/" data-ev="term_author_cases">розбори управлінських ситуацій</a>. Свої цифри можна порахувати в <a href="/diagnostyka/" data-ev="term_author_diag">діагностиці бізнесу</a>.</p></aside>
<div class="pn">${prev ? `<a href="${href(prev.id)}">← ${esc(prev.n)}</a>` : '<span></span>'}${next ? `<a href="${href(next.id)}" style="text-align:right">${esc(next.n)} →</a>` : '<span></span>'}</div>
<div class="row"><a class="btn acc" href="${BASE}" data-ev="term_cta_quiz">Пройти квіз · 6 хвилин</a><a class="btn ghost" href="${DICT}">До покажчика словника</a></div>
</div></main>
${footer}
</body>
</html>
`;
}

/* ── покажчик ── */
function indexPage(lastmod) {
  const n = TERMS.length, word = pl(n, ['стаття', 'статті', 'статей']), url = SITE + DICT;
  const title = `Словник для керівників: ${n} ${pl(n, ['поняття', 'поняття', 'понять'])}, метрики й посади · ${BRAND}`;
  const desc = `${n} ${word} для керівників: гроші, продажі й маркетинг, люди, стратегія, операції. У кожній є визначення, приклад на цифрах або кейс і типова помилка.`;
  const graph = [
    { '@type': 'CollectionPage', '@id': url, url, name: `Словник для керівників: ${n} ${word}`, description: desc, inLanguage: 'uk', isPartOf: { '@id': webSite['@id'] }, author: { '@id': person['@id'] }, dateModified: lastmod, mainEntity: { '@id': termSet['@id'] } },
    Object.assign({}, termSet, { hasDefinedTerm: ORDER.map(id => ({ '@type': 'DefinedTerm', name: T[id].n, url: SITE + href(id) })) }),
    { '@type': 'BreadcrumbList', itemListElement: [[BRAND, SITE + BASE], ['Словник']].map(([name, item], k) => Object.assign({ '@type': 'ListItem', position: k + 1, name }, item ? { item } : {})) },
    webSite, person,
  ];
  return `${head({ title, desc, url, ogTitle: `Словник для керівників: ${n} ${word}`, ogDesc: desc, graph }).replace('og:type" content="article"', 'og:type" content="website"')}
<body>
${top}
<main><div class="wrap">
<span class="kicker">Словник</span>
<h1 class="th">${n} ${word}: поняття, метрики, посади</h1>
<p class="lead">У кожній статті: що це, приклад на цифрах або кейс, як це застосовують у роботі, і типова помилка.</p>
<div class="row" style="margin-top:18px"><a class="btn ghost" href="${BASE}#dict">Шукати за словом або за абеткою</a><a class="btn acc" href="${BASE}" data-ev="term_cta_quiz">Пройти квіз · 6 хвилин</a></div>
<div class="modes" style="margin-top:26px">${ZK.map(z => `<a class="chip" href="#z-${z}">${esc(ZONES[z])}</a>`).join('')}</div>
${ZK.map(z => { const tps = TOPICS.filter(tp => tp.z === z), c = tps.reduce((s, tp) => s + tp.t.length, 0);
    return `<section class="zn" id="z-${z}"><h2>${esc(ZONES[z])} <span>${c}</span></h2>${tps.map(tp => `<div class="st"><h3 class="sn">${esc(tp.n)}</h3><div class="tl">${tp.t.map(id => `<a href="${href(id)}">${esc(T[id].n)}</a>`).join('')}</div></div>`).join('')}</section>`; }).join('\n')}
</div></main>
${footer}
</body>
</html>
`;
}

/* ── стилі й код статичних сторінок ── */
const extraCss = `
/* статичні сторінки словника: зібрано tools/build-dictionary.mjs */
a.brand,a.tab{text-decoration:none;display:inline-flex;align-items:center}
.th{font-size:clamp(30px,6vw,44px)}
.zn{scroll-margin-top:70px}.zn>h2{display:flex;align-items:baseline;gap:10px;font:600 24px/1.25 var(--serif);margin:0;padding-bottom:8px;border-bottom:2px solid var(--ink)}
.zn>h2 span{font:400 14px var(--body);color:var(--ink2)}
.st h3.sn{margin:0;line-height:1.6}
.selfq{margin-top:40px;padding-top:22px;border-top:2px solid var(--ink)}
.selfq .why[hidden]{display:none}.selfq .why .links{margin-bottom:4px}
.sib{margin-top:40px}.sib h2{font:500 13px var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--ink2);margin:0;padding-bottom:10px;border-bottom:2px solid var(--ink)}
.case{display:grid;gap:12px;margin-top:30px}
.case a{display:block;text-decoration:none;padding:18px 20px 20px;border-radius:24px;background:var(--card)}
.case a .kicker{margin-bottom:8px}
.case a b{display:block;font:700 19px/1.3 var(--serif)}
.case a span:last-child{display:block;margin-top:6px;font-size:15px;line-height:1.45;color:var(--ink2)}
.case a:hover b{color:var(--acc)}
@media (min-width:700px){.case.two{grid-template-columns:1fr 1fr}}
.deep{margin-top:8px}
.deep h2{font:700 clamp(22px,4.6vw,27px)/1.2 var(--serif);margin:34px 0 12px}
.deep p,.deep li{font-size:18px}
.deep p,.deep ul,.deep ol{max-width:40em}
.deep p{margin:0 0 14px}
.deep ul,.deep ol{margin:0 0 16px;padding-left:1.25em}
.deep li{margin-bottom:6px}
.deep .tw{overflow-x:auto;margin:4px 0 18px}
.deep table{border-collapse:collapse;width:100%;font-size:16px;line-height:1.4}
.deep th,.deep td{text-align:left;vertical-align:top;padding:10px 16px 10px 0;border-bottom:1px solid var(--line)}
.deep th:last-child,.deep td:last-child{padding-right:0}
.deep th{font:640 14px/1.3 var(--body);color:var(--ink2);border-bottom:2px solid var(--ink)}
@media (max-width:560px){.deep p,.deep li{font-size:17px}.deep table{font-size:15px}.deep th,.deep td{padding-right:12px}}
`;
const pageJs = `/* статичні сторінки словника: зібрано tools/build-dictionary.mjs */
(function(){
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  var id=document.body.getAttribute("data-term");
  if(id){ev("term_page");try{var v=JSON.parse(localStorage.getItem("mb_seen")||"[]");if(Array.isArray(v)&&v.indexOf(id)<0){v.push(id);localStorage.setItem("mb_seen",JSON.stringify(v))}}catch(e){}}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ev]");if(a)ev(a.getAttribute("data-ev"))});
  var box=document.querySelector(".selfq");if(!box)return;
  var opts=box.querySelectorAll(".opt"),why=box.querySelector(".why"),verdict=why.querySelector(".v");
  opts.forEach(function(b){b.addEventListener("click",function(){
    var ok=b.hasAttribute("data-ok");
    opts.forEach(function(o){o.disabled=true;if(o.hasAttribute("data-ok"))o.classList.add("ok")});
    if(!ok)b.classList.add("no");
    verdict.textContent=ok?"Правильно.":"Правильну відповідь виділено.";verdict.className="v "+(ok?"ok":"no");
    why.hidden=false;ev("term_q_answer");why.scrollIntoView({block:"nearest",behavior:"smooth"});
  })});
})();
`;

/* ── збірка ── */
const pages = {}; // шлях → дата зміни
// Дата зміни оновлюється, лише коли змінився зміст сторінки: новий колір чи шрифт новою датою не вважаємо.
const clean = s => s.replace(/<meta name="theme-color"[^>]*>|<style>[\s\S]*?<\/style>/g, '').replace(/"dateModified":"[^"]*"/g, '');
const onDisk = rel => (fs.existsSync(path.join(ROOT, rel)) ? sha(clean(read(rel))) : '');
const emit = (rel, key, build) => {
  const h = sha(clean(build('0000-00-00'))), old = manifest.pages[key];
  const lastmod = old && (old.hash === h || onDisk(rel) === h) ? old.lastmod : TODAY;
  manifest.pages[key] = { hash: h, lastmod };
  write(rel, build(lastmod));
  pages[key] = lastmod;
};
// Прибрати сторінки статей, яких у словнику більше немає.
for (const id of Object.keys(manifest.terms)) if (!T[id]) { fs.rmSync(path.join(ROOT, 'business', manifest.terms[id].slug), { recursive: true, force: true }); delete manifest.pages[BASE + manifest.terms[id].slug + '/']; delete manifest.terms[id]; }
write('business/dictionary.css', css.trim() + '\n' + extraCss);
write('business/dictionary.js', pageJs);
emit('business/dictionary/index.html', DICT, indexPage);
for (const id of ORDER) emit(`business/${slug(id)}/index.html`, href(id), d => termPage(T[id], d));

/* ── командний квіз: ті самі запитання всій команді, звіт про розбіжності ── */
const TEAM = BASE + 'komanda/';
if (Object.values(manifest.terms).some(t => t.slug === 'komanda')) throw new Error('Адреса /business/komanda/ зайнята статтею словника');
// По два запитання з кожної зони: одне про поняття, одне ситуаційне. Набір сталий, поки не змінюються самі запитання.
const teamQs = ZK.flatMap(z => { const zq = QUIZ.filter(q => q.z === z); const a = zq.find(q => q.d), b = zq.find(q => !q.d); return [a, b].filter(Boolean); }).slice(0, 10);
const teamTag = 'MB' + sha(teamQs.map(q => q.q).join('|')).slice(0, 3).toUpperCase();
const teamPage = lastmod => {
  const url = SITE + TEAM, n = teamQs.length;
  const title = `Командний квіз: ${n} запитань для команди керівників · ${BRAND}`;
  const desc = `Дайте керівникам ті самі ${n} запитань про гроші, продажі й людей. Звіт покаже, де відповіді розходяться і де всі помиляються однаково. Без реєстрації.`;
  const graph = [{ '@type': 'WebPage', '@id': url, url, name: 'Командний квіз', description: desc, inLanguage: 'uk', isPartOf: { '@id': webSite['@id'] }, author: { '@id': person['@id'] }, dateModified: lastmod }, webSite, person];
  const qs = teamQs.map((q, i) => `<fieldset class="tq"><legend><span class="small">${i + 1} із ${n} · ${esc(ZONES[q.z])}</span>${esc(q.q)}</legend>${shuffled(q.a, 'team' + i).map(([a, k]) => `<label class="topt"><input type="radio" name="q${i}" value="${k}"><span>${esc(a)}</span></label>`).join('')}</fieldset>`).join('\n');
  const data = { tag: teamTag, url, qs: teamQs.map(q => ({ q: q.q, a: q.a, w: q.w, t: q.t.map(x => [T[x].n, href(x)]) })) };
  return `${head({ title, desc, url, ogTitle: 'Командний квіз: у команди однакові правила гри?', ogDesc: desc, graph })}
<body>
${top.replace(' aria-current="page"', '')}
<main><div class="wrap">
<article class="team">
  <nav class="crumbs" aria-label="Шлях"><a href="${BASE}">${BRAND}</a> / Командний квіз</nav>
  <h1 class="th">У команди однакові правила гри?</h1>
  <p class="lead">Дайте керівникам ті самі ${n} запитань про гроші, продажі й людей. Звіт покаже, де відповіді розходяться і де всі помиляються однаково. На зустрічі обговорите саме це.</p>
  <ol class="how">
    <li>Надішліть команді посилання на цю сторінку.</li>
    <li>Кожен відповідає на запитання й отримує код зі своїми відповідями. Це п’ять хвилин.</li>
    <li>Учасники надсилають коди вам. Ви вставляєте їх у форму внизу сторінки.</li>
    <li>Звіт показує, які запитання варто обговорити на зустрічі.</li>
  </ol>
  <div class="row"><button class="btn" type="button" id="tinvite" data-ev="team_invite">Скопіювати запрошення</button><a class="btn ghost" href="#play">Пройти самому</a><a class="btn ghost" href="#report">Зібрати звіт</a></div>
  <p class="small" style="margin-top:14px">Без реєстрації. Відповіді нікуди не надсилаються: вони зашиті в код, який учасник передає сам.</p>

  <section id="play">
    <h2>Запитання</h2>
    <form id="tplay" novalidate>
      <label class="small" for="tname">Ваше ім’я, його побачить організатор</label>
      <input class="tin" id="tname" autocomplete="given-name" maxlength="30" style="max-width:22em;margin-bottom:26px">
${qs}
      <button class="btn" type="submit">Отримати код</button>
      <p class="tmsg" id="tmsg" role="status" aria-live="polite"></p>
    </form>
    <div class="card" id="tcodebox" hidden>
      <span class="kicker">Ваш код</span>
      <code class="tcode" id="tcode"></code>
      <div class="row" style="margin-top:0"><button class="btn" type="button" id="tcopy" data-ev="team_copy_code">Скопіювати код</button></div>
      <p class="small" style="margin:12px 0 0">Надішліть його організаторові. Правильні відповіді побачите у звіті.</p>
    </div>
    <noscript><p class="small">Щоб отримати код і зібрати звіт, увімкніть JavaScript.</p></noscript>
  </section>

  <section id="report">
    <h2>Звіт організатора</h2>
    <label class="small" for="tcodes">Вставте коди учасників, кожен з нового рядка</label>
    <textarea class="tin" id="tcodes" spellcheck="false" placeholder="${teamTag}-0123012301-Олена"></textarea>
    <div class="row"><button class="btn" type="button" id="treport">Зібрати звіт</button><button class="btn ghost" type="button" id="tdemo">Подивитися приклад</button></div>
    <p class="tmsg" id="trmsg" role="status" aria-live="polite"></p>
    <div id="tout" aria-live="polite"></div>
  </section>

  <section>
    <h2>Що далі</h2>
    <p>Розбіжності у звіті показують, де команда рахує по-різному. Домовитися про спільні правила допомагає <a href="/stratehichna-sesiia/">стратегічна сесія</a>. Якщо питання до цифр, а не до термінів, почніть з <a href="/diagnostyka/">діагностики бізнесу</a>.</p>
    <div class="row"><a class="btn ghost" href="${BASE}" data-ev="team_to_quiz">Особистий квіз: ${QUIZ_LEN} ${pl(QUIZ_LEN, ['запитання', 'запитання', 'запитань'])}</a><a class="btn ghost" href="${DICT}">Словник</a></div>
  </section>
</article>
</div></main>
${footer}
<script>window.TEAM=${ld(data)}</script>
<script src="${BASE}komanda.js" defer></script>
</body>
</html>
`;
};
const teamCss = `
.team .how{display:grid;gap:10px;margin:22px 0 0;padding:0;list-style:none;counter-reset:h}
.team .how li{counter-increment:h;position:relative;padding-left:40px}
.team .how li::before{content:counter(h);position:absolute;left:0;top:1px;width:26px;height:26px;border-radius:50%;background:var(--ink);color:var(--paper);font:600 14px/26px var(--body);text-align:center}
.team section{margin-top:52px}
.team section>h2{margin-bottom:20px}
.tq{min-width:0;margin:0 0 28px;padding:0;border:0}
.tq legend{padding:0;margin-bottom:12px;font:400 20px/1.4 var(--serif)}
.tq legend .small{display:block;margin-bottom:6px;font-family:var(--body)}
.topt{display:block;position:relative;margin-top:8px;cursor:pointer}
.topt input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.topt span{display:block;padding:13px 16px;border:1px solid var(--line);border-radius:6px;background:var(--card);line-height:1.45}
.topt input:checked+span{border-color:var(--green);background:var(--okbg);box-shadow:inset 0 0 0 1px var(--green)}
.topt input:focus-visible+span{outline:2px solid var(--green);outline-offset:2px}
.tin{display:block;width:100%;margin-top:6px;padding:12px 14px;border:1px solid var(--line);border-radius:6px;background:var(--card);color:var(--ink);font:400 16px/1.4 var(--body)}
textarea.tin{min-height:130px;resize:vertical;font:400 14px/1.5 ui-monospace,Menlo,Consolas,monospace}
.tcode{display:block;margin:0 0 14px;padding:12px 14px;border:1px dashed var(--ink);border-radius:6px;background:var(--paper);font:600 15px/1.4 ui-monospace,Menlo,Consolas,monospace;word-break:break-all}
#tcodebox{margin-top:18px}
.tmsg{margin:12px 0 0;color:var(--acc);font-weight:600}
.tmsg:empty{display:none}
.tr{margin-top:14px}
.tr .q{margin-bottom:12px}
.tbars{display:grid;gap:8px;margin:0 0 12px;padding:0;list-style:none}
.tbars li{position:relative;overflow:hidden;padding:10px 12px;border:1px solid var(--line);border-radius:6px;line-height:1.4}
.tbars li>i{position:absolute;inset:0 auto 0 0;background:var(--nobg)}
.tbars li.ok{border-color:var(--green)}
.tbars li.ok>i{background:var(--okbg)}
.tbars li>span{position:relative;display:block}
.tbars b{font-weight:600}
`;
const teamJs = `/* командний квіз: зібрано tools/build-dictionary.mjs */
(function(){
  var d=document,T=window.TEAM;if(!T)return;var N=T.qs.length;
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
  var copy=function(text,btn,label){try{navigator.clipboard.writeText(text).then(function(){btn.textContent="Скопійовано";setTimeout(function(){btn.textContent=label},1800)})}catch(e){}};
  var $=function(id){return d.getElementById(id)};
  $("tinvite").addEventListener("click",function(){copy("Пройдіть, будь ласка, "+N+" запитань (це п’ять хвилин) і надішліть мені код, який отримаєте наприкінці: "+T.url+"#play",this,"Скопіювати запрошення")});
  var form=$("tplay"),box=$("tcodebox"),msg=$("tmsg");
  form.addEventListener("submit",function(e){e.preventDefault();
    var a="",miss=0;for(var i=0;i<N;i++){var c=form.querySelector('input[name="q'+i+'"]:checked');if(c)a+=c.value;else{a+="x";miss++}}
    if(miss===N){msg.textContent="Дайте відповідь хоча б на одне запитання.";box.hidden=true;return}
    msg.textContent=miss?"Без відповіді лишилося запитань: "+miss+". Код усе одно можна надіслати.":"";
    var name=($("tname").value||"").replace(/[\\r\\n-]+/g," ").trim().slice(0,30);
    $("tcode").textContent=T.tag+"-"+a+(name?"-"+name:"");box.hidden=false;box.scrollIntoView({block:"nearest",behavior:"smooth"});ev("team_code");
  });
  $("tcopy").addEventListener("click",function(){copy($("tcode").textContent,this,"Скопіювати код")});
  var re=new RegExp("(MB[0-9A-F]{3})-([0-9x]{"+N+"})(?:-(.*))?$");
  function parse(text){var rows=[],bad=0,other=0;text.split(/\\n+/).forEach(function(l){l=l.trim();if(!l)return;var m=l.match(re);if(!m){bad++;return}if(m[1]!==T.tag){other++;return}rows.push({a:m[2],name:(m[3]||"").trim()||"Учасник "+(rows.length+1)})});return{rows:rows,bad:bad,other:other}}
  function report(rows){
    var items=T.qs.map(function(q,i){var cnt={},who={},n=0;rows.forEach(function(r){var v=r.a.charAt(i);if(v==="x")return;n++;cnt[v]=(cnt[v]||0)+1;(who[v]=who[v]||[]).push(r.name)});
      var keys=Object.keys(cnt),right=cnt["0"]||0;return{q:q,i:i,cnt:cnt,who:who,n:n,right:right,kind:!n?"none":keys.length===1?(keys[0]==="0"?"ok":"same"):"split"}});
    var rank={same:0,split:1,ok:2,none:3};
    items.sort(function(a,b){return rank[a.kind]-rank[b.kind]||(a.n?a.right/a.n:1)-(b.n?b.right/b.n:1)||a.i-b.i});
    var talk=items.filter(function(x){return x.kind==="same"||x.kind==="split"});
    var h='<p class="lead" style="margin-top:22px">Учасників: '+rows.length+". "+(talk.length?"Запитань, які варто обговорити: "+talk.length+".":"Усі відповіли однаково й правильно.")+"</p>";
    items.forEach(function(x){
      var label=x.kind==="same"?"Усі помилилися однаково":x.kind==="split"?"Відповіді розійшлися: правильно "+x.right+" із "+x.n:x.kind==="ok"?"Усі відповіли правильно":"Ніхто не відповів";
      h+='<div class="card tr"><span class="kicker">'+label+'</span><p class="q">'+(x.i+1)+". "+esc(x.q.q)+'</p><ul class="tbars">';
      x.q.a.forEach(function(t,k){var c=x.cnt[k]||0;if(!c&&k!==0)return;h+='<li'+(k===0?' class="ok"':"")+'><i style="width:'+(x.n?Math.round(c/x.n*100):0)+'%"></i><span><b>'+c+"</b> · "+esc(t)+(k===0?" · правильна відповідь":"")+(c?'<span class="small"> '+esc(x.who[k].join(", "))+"</span>":"")+"</span></li>"});
      h+="</ul>";
      if(x.kind!=="ok"){h+='<p class="small" style="margin:0">'+esc(x.q.w)+"</p>";if(x.q.t.length)h+='<div class="links" style="margin-top:10px">'+x.q.t.map(function(t){return '<a class="chip" href="'+t[1]+'">'+esc(t[0])+"</a>"}).join(" ")+"</div>"}
      h+="</div>"});
    $("tout").innerHTML=h;
  }
  function run(){var p=parse($("tcodes").value),m=$("trmsg"),note=[];
    if(p.bad)note.push("Не вдалося прочитати рядків: "+p.bad+".");if(p.other)note.push("Кодів від іншої версії запитань: "+p.other+".");
    if(!p.rows.length){m.textContent=(note.join(" ")+" Вставте хоча б один код.").trim();$("tout").innerHTML="";return}
    m.textContent=note.join(" ");report(p.rows);ev("team_report");$("tout").scrollIntoView({block:"start",behavior:"smooth"})}
  $("treport").addEventListener("click",run);
  $("tdemo").addEventListener("click",function(){var names=["Олена","Андрій","Ірина","Максим","Тарас"],pat=["0000000000","0010030000","0210000100","0010020030","0013000000"];
    $("tcodes").value=names.map(function(n,i){return T.tag+"-"+pat[i].slice(0,N)+"-"+n}).join("\\n");run();ev("team_demo")});
})();
`;
fs.appendFileSync(path.join(ROOT, 'business/dictionary.css'), teamCss + '.author{margin-top:34px;padding:18px 20px 20px;border-radius:24px;background:var(--card)}.author p{margin:6px 0 0}.author .small{display:block}\n' + themeCss + '\n');
write('business/komanda.js', teamJs);
emit('business/komanda/index.html', TEAM, teamPage);

/* ── сторінка квізу: записати й занести в карту сайту ── */
const spaHash = sha(clean(spa)), oldSpa = manifest.pages[BASE];
manifest.pages[BASE] = { hash: spaHash, lastmod: oldSpa && (oldSpa.hash === spaHash || onDisk('business/index.html') === spaHash) ? oldSpa.lastmod : TODAY };
pages[BASE] = manifest.pages[BASE].lastmod;
write('business/index.html', spa);


/* ── карта сайту ── */
write(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
const urlCount = writeSitemap(ROOT);
console.log(`статей ${n}, тем ${TOPICS.length}, із запитанням ${ORDER.filter(id => qFor(id)).length}; адрес у sitemap ${urlCount}; змінено сьогодні ${Object.values(pages).filter(d => d === TODAY).length}`);
