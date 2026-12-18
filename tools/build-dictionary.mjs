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
const person = { '@type': 'Person', '@id': SITE + '/#nikita', name: AUTHOR.name, url: SITE + '/main/', sameAs: [AUTHOR.url] };
const termSet = { '@type': 'DefinedTermSet', '@id': SITE + DICT + '#set', name: `${BRAND}: словник для керівників`, url: SITE + DICT, inLanguage: 'uk' };


/* ── сторінка квізу: посилання на покажчик, опис, розмітка ── */
const n = TERMS.length;
const spaDesc = `Квіз для керівників на 6 хвилин і словник бізнес-термінів: ${n} ${pl(n, ['стаття', 'статті', 'статей'])} про метрики, поняття й посади з прикладами на цифрах і типовими помилками.`;
spa = spa.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(spaDesc)}">`);
if (!spa.includes(`href="${DICT}"`)) spa = spa.replace('<a href="https://www.linkedin.com/in/', `<a href="${DICT}">усі статті словника</a> · <a href="https://www.linkedin.com/in/`);
// Посилання на сторінку консалтингу стоїть першим у переліку автора.
if (!spa.includes('href="/main/"')) spa = spa.replace('Зібрав Нікіта Конєв: <a ', 'Зібрав Нікіта Конєв: <a href="/main/" data-ev="main_click_footer">консалтинг для власників і CEO</a> · <a ');
if (!spa.includes('href="/main/"')) throw new Error('Не вдалося додати посилання на /main/ у футер business/index.html');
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
if (!spa.includes('fonts.gstatic.com')) spa = spa.replace('<link rel="preconnect" href="https://fonts.googleapis.com">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link rel="preconnect" href="https://fonts.googleapis.com">');

const clarity = (spa.match(/<script>\(function\(c,l,a,r,i,t,y\)[\s\S]*?<\/script>/) || [''])[0];
const fonts = (spa.match(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link href="https:\/\/fonts\.googleapis\.com[^>]+>/) || [''])[0];
const css = (spa.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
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
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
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
  const base = t.n.includes(':') ? `${t.n} — що це, ${ex} і типова помилка` : `${t.n}: що це, ${ex} і типова помилка`;
  const title = (base + ' · ' + BRAND).length <= 70 ? base + ' · ' + BRAND : base;
  const tail = ` ${t.k ? 'Кейс' : 'Приклад'}, як це застосовують у роботі, і типова помилка.`;
  const desc = (t.w + tail).length <= 165 ? t.w + tail : t.w.length <= 165 ? t.w : t.w.slice(0, 160).replace(/\s+\S*$/, '') + '…';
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
  return `${head({ title, desc, url, ogTitle: base, ogDesc: t.w, graph })}
<body data-term="${esc(t.id)}">
${top}
<main><div class="wrap">
<article>
  <nav class="crumbs" aria-label="Шлях"><a href="${DICT}">Словник</a> / <a href="${DICT}#z-${t.z}">${esc(ZONES[t.z])}</a> / ${esc(tp.n)}</nav>
  <h1 class="th">${esc(t.n)}</h1>${t.e ? `<p class="en">${esc(t.e)}</p>` : ''}
  <dl><div class="lead1"><dt>Що це</dt><dd>${esc(t.w)}</dd></div>
  <div><dt>${t.k ? 'Кейс' : 'Приклад'}</dt><dd>${esc(t.x)}</dd></div>
  <div><dt>У роботі</dt><dd>${esc(t.j)}</dd></div>
  <div><dt>Типова помилка</dt><dd>${esc(t.m)}</dd></div>
  ${t.s ? `<div><dt>Джерело</dt><dd class="small">${t.s[1] ? `<a href="${esc(t.s[1])}" target="_blank" rel="noopener">${esc(t.s[0])}</a>` : esc(t.s[0])}</dd></div>` : ''}</dl>
</article>${quiz}
${sib.length ? `<section class="sib"><h2>Поруч у темі «${esc(tp.n)}»</h2>${sib.map(s => `<a class="hit" href="${href(s.id)}"><b>${esc(s.n)}</b><span>${esc(firstSentence(s))}</span></a>`).join('')}</section>` : ''}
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
    verdict.textContent=ok?"Правильно.":"Правильна відповідь позначена зеленим.";verdict.className="v "+(ok?"ok":"no");
    why.hidden=false;ev("term_q_answer");why.scrollIntoView({block:"nearest",behavior:"smooth"});
  })});
})();
`;

/* ── збірка ── */
const pages = {}; // шлях → дата зміни
const emit = (rel, key, build) => {
  // Дата зміни оновлюється, лише коли змінився зміст сторінки.
  const probe = build('0000-00-00'), h = sha(probe), old = manifest.pages[key];
  const lastmod = old && old.hash === h ? old.lastmod : TODAY;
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

/* ── сторінка квізу: записати й занести в карту сайту ── */
const spaHash = sha(spa), oldSpa = manifest.pages[BASE];
manifest.pages[BASE] = { hash: spaHash, lastmod: oldSpa && oldSpa.hash === spaHash ? oldSpa.lastmod : TODAY };
pages[BASE] = manifest.pages[BASE].lastmod;
write('business/index.html', spa);


/* ── карта сайту ── */
write(manifestPath, JSON.stringify(manifest, null, 1) + '\n');
const urlCount = writeSitemap(ROOT);
console.log(`статей ${n}, тем ${TOPICS.length}, із запитанням ${ORDER.filter(id => qFor(id)).length}; адрес у sitemap ${urlCount}; змінено сьогодні ${Object.values(pages).filter(d => d === TODAY).length}`);
