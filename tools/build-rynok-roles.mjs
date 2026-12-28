#!/usr/bin/env node
// Сторінки вакансій за ролями для пошукових систем: /rynok/<роль>/.
//
// Джерела: rynok/listings.json (перелік оголошень) і rynok/index.html (стилі, шапка, футер, дата зрізу).
// Обидва файли щопонеділка оновлює задача зі зрізом вакансій, тому цей скрипт запускає
// GitHub Actions після кожного пушу (.github/workflows/site.yml). Вручну: node tools/build-rynok-roles.mjs
//
// Роль визначається за назвою посади, а не за полем «функція»: так на сторінку генерального директора
// потрапляють CEO з усіх галузей, а не лише ті, кого класифікатор відніс до «загального керівництва».

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSitemap } from './sitemap.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://koniev.com.ua';
const BASE = '/rynok/';
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const write = (p, s) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ld = o => JSON.stringify(o).replace(/</g, '\\u003c');
const nf = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const pl = (n, f) => f[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2];

/* ── ролі ── */
const B = '(?<![a-zа-яіїєґ])', E = '(?![a-zа-яіїєґ])';
// В абревіатурах трапляються кириличні літери замість латинських («СЕО», «СОО»).
const LOOK = { c: '[cс]', e: '[eе]', o: '[oо]', t: '[tт]', m: '[mм]', p: '[pр]', h: '[hн]', i: '[iі]' };
const ab = s => [...s].map(ch => LOOK[ch] || ch).join('');
// term: адреса статті словника про цю роль і те, як її назвати в посиланні. Сторінка ролі веде на статтю, стаття веде на вакансії
// (tools/dictionary-links.json): статті про посади збирають найбільше показів у пошуку, а вакансії найбільше відвідувань.
const ROLES = [
  { slug: 'heneralnyi-dyrektor', h1: 'Вакансії генерального директора (CEO)', link: 'генеральний директор', term: ['ceo', 'CEO'],
    re: `(${ab('ceo')}|chief executive|генеральн\\S+ директор\\S*|директор\\S* генеральн\\S+|генеральный директор|директор компанії|директор\\S* підприємства|директор\\S* виробничого підприємства|керівник підприємства|керівник компанії|managing director|керуюч\\S+ директор\\S*|general manager)` },
  { slug: 'finansovyi-dyrektor', h1: 'Вакансії фінансового директора (CFO)', link: 'фінансовий директор', term: ['cfo', 'CFO'],
    re: `(${ab('cfo')}|chief financial|фінансов\\S+ директор\\S*|финансов\\S+ директор\\S*|директор\\S* фінансов\\S+|директор\\S* з фінансів|finance director|financial director|director of finance|head of finance|vp of finance)` },
  { slug: 'operatsiinyi-dyrektor', h1: 'Вакансії операційного й виконавчого директора (COO)', link: 'операційний директор', term: ['coo', 'COO'],
    re: `(${ab('coo')}|chief operating|chief operations|операційн\\S+ директор\\S*|операционн\\S+ директор\\S*|виконавч\\S+ директор\\S*|директор\\S* виконавч\\S+|исполнительн\\S+ директор\\S*|operations director|director of operations|head of operations|vp of operations|chief of staff)` },
  { slug: 'komertsiinyi-dyrektor', h1: 'Вакансії комерційного директора й директора з продажу', link: 'комерційний директор', term: ['cco', 'CCO, комерційний директор,'],
    re: `(${ab('cco')}|chief commercial|${ab('cro')}|chief revenue|комерційн\\S+ директор\\S*|коммерческ\\S+ директор\\S*|директор\\S* комерційн\\S+|commercial director|директор\\S* з продаж\\S*|директор\\S* по продаж\\S*|sales director|director of sales|head of sales|vp of sales|керівник\\S* відділу продаж\\S*|chief sales)` },
  { slug: 'dyrektor-z-marketynhu', h1: 'Вакансії директора з маркетингу (CMO)', link: 'директор з маркетингу', term: ['cmo', 'CMO'],
    re: `(${ab('cmo')}|chief marketing|директор\\S* з маркетингу|директор\\S* по маркетингу|маркетинг-директор\\S*|marketing director|director of marketing|head of marketing|vp of marketing|керівник\\S* відділу маркетингу|brand director)` },
  { slug: 'tekhnichnyi-dyrektor', h1: 'Вакансії технічного директора (CTO, CIO)', link: 'технічний директор', term: ['cto', 'CTO'],
    re: `(${ab('cto')}|chief technology|chief te\\S*nical|${ab('cio')}|chief information officer|технічн\\S+ директор\\S*|техническ\\S+ директор\\S*|technical director|director of engineering|head of engineering|vp of engineering|head of it|it[- ]директор\\S*|директор\\S* з (іт|it)|engineering director)` },
  { slug: 'hr-dyrektor', h1: 'Вакансії HR-директора (HRD)', link: 'HR-директор', term: ['chro', 'CHRO, директор з персоналу,'],
    re: `(${ab('hrd')}|${ab('chro')}|chief people|chief human|hr[- ]директор\\S*|hr director|human resources? director|директор\\S* з персоналу|директор\\S* з управління персоналом|директор\\S* по (роботі з )?персонал\\S+|head of hr|head of people|people director|vp of people)` },
  { slug: 'dyrektor-z-produktu', h1: 'Вакансії директора з продукту (CPO)', link: 'директор з продукту', term: ['cpo', 'CPO'],
    re: `(${ab('cpo')}|chief product|директор\\S* з продукту|product director|director of product|head of product|vp of product)` },
  { slug: 'dyrektor-z-vyrobnytstva', h1: 'Вакансії директора й керівника виробництва', link: 'директор з виробництва',
    re: `(директор\\S* (з |по )?виробництв\\S*|виробнич\\S+ директор\\S*|production director|director of production|head of production|керівник\\S* виробництва|начальник\\S* виробництва|директор\\S* заводу|plant manager|plant director)` },
  { slug: 'dyrektor-z-rozvytku', h1: 'Вакансії директора з розвитку бізнесу', link: 'директор з розвитку',
    re: `(business development director|head of business development|chief business development|cbdo|директор\\S* з розвитку|керівник\\S* (з|із) розвитку бізнесу|chief growth|head of growth|chief strategy|head of strategy|директор\\S* зі стратегі\\S+)` },
].map(r => Object.assign(r, { rx: new RegExp(B + r.re + E, 'i') }));

/* ── дані ── */
// Адреси сторінки консалтингу і групи: tools/site.json. Сторінку /rynok/ збирають окремо (з шаблону),
// тому її посилання тут приводяться до цих адрес після кожного оновлення, а сторінки ролей успадковують їх.
const CFG = JSON.parse(read('tools/site.json'));
const HOME = CFG.consulting, CLUB = CFG.club;
// Третє запрошення в переліку вакансій: діагностика бізнесу й консалтинг. У шаблоні на Mac його немає,
// тому скрипт дописує його в rynok/index.html після кожного зрізу. Чому саме в перелік: до блоку про автора
// внизу сторінки, де стояло єдине посилання на консалтинг, доходить приблизно кожен сьомий відвідувач,
// а перелік гортають майже всі (Clarity, 21–27 грудня 2026: reach_author 7 сеансів, reach_explorer 47).
// Поки триває набір у групу, друге місце в черзі лишається за нею; з 1 січня 2027 року його займає це запрошення.
const CLUB_UNTIL = '2026-12-31T22:00:00Z';
const PROMO_BIZ = `<tr class="promo"><td colspan="6"><b>Керуєте бізнесом або продажами?</b> Перевірте, чи окупає перша покупка залучення клієнта: чотири числа за місяць, п'ять хвилин, без реєстрації. Якщо цифри не сходяться, розберу їх в аудиті.<br><a class="btn sm" data-ev="cta_diag_list" href="/diagnostyka/">Діагностика бізнесу · 5 хв</a> <a class="btn ghost sm" data-ev="cta_consulting_list" href="${HOME}">Консалтинг для власників і CEO</a></td></tr>`;
function withBizPromo(html) {
  const def = 'const PROMO_BIZ=`' + PROMO_BIZ + '`;', order = `const PROMOS=Date.now()<Date.parse("${CLUB_UNTIL}")?[PROMO_SV,PROMO_CLUB,PROMO_BIZ]:[PROMO_SV,PROMO_BIZ,PROMO_CLUB];`;
  // Уже дописане запрошення оновлюємо на місці: текст і адреса консалтингу могли змінитися.
  if (html.includes('const PROMO_BIZ=`')) return html.replace(/const PROMO_BIZ=`[\s\S]*?`;/, () => def).replace(/const PROMOS=[^;]*;/, () => order);
  const club = html.match(/const PROMO_CLUB=`[\s\S]*?`;/), turn = 'st.page%2?PROMO_CLUB:PROMO_SV';
  if (!club || !html.includes(turn)) { console.warn('УВАГА: у rynok/index.html змінився код переліку, запрошення на діагностику не додано. Перевірте tools/build-rynok-roles.mjs.'); return html; }
  return html.replace(club[0], () => club[0] + '\n  ' + def + '\n  ' + order).replace(turn, 'PROMOS[st.page%PROMOS.length]');
}
let main = read('rynok/index.html');
{
  let fixed = main.replace(/(data-ev="cta_club[a-z_]*" href=")https:\/\/koniev\.com\.ua\/(?:poza-rolliu\/)?(")/g, `$1${SITE}${CLUB}$2`);
  if (HOME === '/') fixed = fixed.replace(/(href="|"url": ?")((?:https:\/\/koniev\.com\.ua)?)\/main\/(?=["#?])/g, '$1$2/');
  fixed = withBizPromo(fixed);
  if (fixed !== main) { main = fixed; write('rynok/index.html', main); }
}
const rows = JSON.parse(read('rynok/listings.json')).map(a => ({ site: a[0], title: a[1], emp: a[2], layer: a[3], fn: a[4], place: a[5], pay: a[6], cur: a[7], apps: a[10], flags: a[11], url: a[12], pos: a[13] }));
const need = (m, what) => { if (!m) throw new Error('У rynok/index.html не знайдено: ' + what); return m; };
const snapISO = need(main.match(/"dateModified": ?"(\d{4}-\d{2}-\d{2})"/), 'дату зрізу (dateModified)')[1];
const snapText = need(main.match(/зріз (\d{1,2} [а-яіїє]+ \d{4})/i), 'дату зрізу текстом')[1];
const css = [...main.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const clarity = (main.match(/<script>\(function\(c,l,a,r,i,t,y\)[\s\S]*?<\/script>/) || [''])[0];
const fonts = (main.match(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link href="https:\/\/fonts\.googleapis\.com[^>]+>/) || [''])[0];
const footer = need(main.match(/<footer>[\s\S]*?<\/footer>/), 'футер')[0];
const follow = (main.match(/<div class="follow">[\s\S]*?<\/div>/) || [''])[0];
const survey = (main.match(/SURVEY_URL="([^"]*)"/) || [, ''])[1] || BASE + '#survey';
const promo = name => { const m = main.match(new RegExp('const ' + name + '=`([\\s\\S]*?)`;')); return m ? m[1].replace(/\$\{SURVEY_URL\|\|"#survey"\}/g, esc(survey)).replace(/href="#/g, `href="${BASE}#`) : ''; };
// На сторінках ролей черга та сама, що й у переліку: анкета, далі група (до кінця набору) або діагностика.
const PROMO = Date.now() < Date.parse(CLUB_UNTIL) ? [promo('PROMO_SV'), promo('PROMO_CLUB'), PROMO_BIZ] : [promo('PROMO_SV'), PROMO_BIZ, promo('PROMO_CLUB')];
// Шапка та сама, що на головній сторінці ринку, але посилання ведуть на її розділи.
const top = need(main.match(/<header class="top">[\s\S]*?<\/header>/), 'шапку')[0].replace(/href="#top"/, `href="${BASE}"`).replace(/href="#/g, `href="${BASE}#`);
const LAYERS = ['C-suite', 'Директори функцій', 'Head of'];
const SC = { 'DOU': 'var(--dou)', 'Djinni': 'var(--dj)', 'work.ua': 'var(--wu)', 'robota.ua': 'var(--ro)', 'Happy Monday': 'var(--hm)', 'Напряму': 'var(--ink)' };
const ORDER = ['DOU', 'Djinni', 'work.ua', 'robota.ua', 'Happy Monday'];
const SITES = [...new Set(rows.map(r => r.site))].filter(s => s !== 'Напряму').sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
const sitesText = SITES.length > 1 ? SITES.slice(0, -1).join(', ') + ' і ' + SITES.at(-1) : SITES.join('');

const tr = r => `<tr><td><a class="t" href="${/^(https?:\/\/|mailto:)/.test(r.url) ? esc(r.url) : '#'}" target="_blank" rel="noopener" data-ev="role_open">${esc(r.title)}</a><div class="e">${esc(r.emp || 'Роботодавця приховано')}${r.flags ? r.flags.split('; ').map(f => `<span class="pill">${esc(f)}</span>`).join('') : ''}</div></td><td><i class="dot" style="background:${SC[r.site] || 'var(--ink)'}"></i> ${esc(r.site)}</td><td>${LAYERS[r.layer]}<div class="e">${esc(r.fn)}</div></td><td>${esc(r.place || '—')}</td><td class="n">${r.pay ? esc(r.pay) : '<span class="e">не вказано</span>'}</td><td class="n">${r.apps != null ? r.apps + ' <span class="e">за 30 днів</span>' : '<span class="e">—</span>'}</td></tr>`;
const table = (list, promoRow) => { const t = list.map(tr); if (promoRow && t.length) t.splice(Math.min(5, t.length), 0, promoRow); return `<div class="tblwrap"><table><thead><tr><th>Вакансія</th><th>Майданчик</th><th>Шар і функція</th><th>Місце</th><th>Зарплата</th><th>Відгуків</th></tr></thead><tbody>${t.join('')}</tbody></table></div>`; };

function page(role, list) {
  const n = list.length, withPay = list.filter(r => r.cur).length, positions = new Set(list.map(r => r.pos)).size, url = SITE + BASE + role.slug + '/';
  const ogol = pl(n, ['відкрите оголошення', 'відкриті оголошення', 'відкритих оголошень']);
  const count = `${nf(n)} ${pl(n, ['оголошення', 'оголошення', 'оголошень'])}`;
  // Довгі назви ролей лишаються без «в Україні», щоб заголовок не обрізався в пошуку.
  const title = `${role.h1} в Україні: ${count}`.length <= 65 ? `${role.h1} в Україні: ${count}` : `${role.h1}: ${count}`;
  const payLine = !n ? '' : withPay ? ` Суму названо в ${nf(withPay)} із них.` : ' Суму не названо в жодному.';
  const desc = n ? `${nf(n)} ${ogol} з ${sitesText} станом на ${snapText}.${payLine} Кожну вакансію можна відкрити на сайті, де її знайдено.` : `Станом на ${snapText} таких оголошень у переліку немає. Перелік оновлюється щопонеділка.`;
  const graph = [
    { '@type': 'CollectionPage', '@id': url, url, name: role.h1, description: desc, inLanguage: 'uk', dateModified: snapISO, isPartOf: { '@id': SITE + BASE }, author: { '@id': SITE + '/#nikita' }, breadcrumb: { '@id': url + '#crumbs' } },
    { '@type': 'BreadcrumbList', '@id': url + '#crumbs', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ринок керівних вакансій', item: SITE + BASE }, { '@type': 'ListItem', position: 2, name: role.h1 }] },
    { '@type': 'Person', '@id': SITE + '/#nikita', name: 'Нікіта Конєв', url: SITE + HOME, sameAs: ['https://www.linkedin.com/in/nikita-koniev-7ba4ba2a9/'] },
  ];
  const about = role.term && fs.existsSync(path.join(ROOT, 'business', role.term[0], 'index.html')) ? `
  <p class="muted rterm">Про саму роль: <a href="/business/${role.term[0]}/" data-ev="role_term">хто такий ${esc(role.term[1])} і за що відповідає</a>.</p>` : '';
  const byLayer = [0, 1, 2].map(l => list.filter(r => r.layer === l).sort((a, b) => (a.cur ? 0 : 1) - (b.cur ? 0 : 1)));
  let promoI = 0;
  const sections = byLayer.map((g, l) => !g.length ? '' : `<section class="lay"><h2>${LAYERS[l]} <span>${nf(g.length)}</span></h2>${l === 2 ? '<p class="muted">На масових сайтах Head of і керівник відділу — це переважно середня ланка.</p>' : ''}${table(g, g.length >= 4 ? PROMO[promoI++] : '')}</section>`).join('\n');
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${BASE}og.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld({ '@context': 'https://schema.org', '@graph': graph })}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fonts}
<link rel="stylesheet" href="${BASE}roles.css">
${clarity}
</head>
<body>
${top}
<main>
<section class="hero"><div class="wrap">
  <div class="eyebrow"><a href="${BASE}">Ринок керівних вакансій</a> · зріз ${esc(snapText)}</div>
  <h1>${esc(role.h1)}</h1>
  <p class="lead">${n ? `<b>${nf(n)} ${ogol}</b> з ${esc(sitesText)}.${payLine} Назва веде на сайт, де вакансію знайдено.` : 'Цього тижня таких оголошень у переліку немає. Перелік оновлюється щопонеділка.'}</p>${about}
  ${n ? `<div class="tiles t3">
    <div class="tile"><span class="num">${nf(n)}</span><span class="l">${pl(n, ['оголошення в переліку', 'оголошення в переліку', 'оголошень у переліку'])}</span></div>
    <div class="tile"><span class="num">${nf(positions)}</span><span class="l">${pl(positions, ['унікальна позиція', 'унікальні позиції', 'унікальних позицій'])}</span></div>
    <div class="tile"><span class="num">${Math.round(withPay / n * 100)}%</span><span class="l">оголошень називають суму</span></div>
  </div>` : ''}
  <nav class="roles" aria-label="Інші ролі">${ROLES.map(r => `<a class="chip"${r.slug === role.slug ? ' aria-current="page"' : ''} href="${BASE}${r.slug}/">${esc(r.link)}</a>`).join('')}</nav>
</div></section>
<section class="blk"><div class="wrap">
${sections}
  <div class="row2"><a class="btn" href="${BASE}#explorer" data-ev="role_all">Усі керівні вакансії з пошуком і фільтрами</a><a class="btn ghost" href="${BASE}#findings" data-ev="role_findings">Що видно з усіх оголошень разом</a></div>
  ${follow}
</div></section>
</main>
${footer}
<script src="${BASE}roles.js" defer></script>
</body>
</html>
`;
}

const extraCss = `
/* сторінки вакансій за ролями: зібрано tools/build-rynok-roles.mjs */
.eyebrow a{color:inherit}
.hero p.rterm{margin:12px 0 0;font-size:15px}
.tiles.t3{grid-template-columns:repeat(3,1fr)}@media (max-width:760px){.tiles.t3{grid-template-columns:repeat(3,1fr);gap:8px}.tiles.t3 .tile{padding:14px 12px}.tiles.t3 .tile .l{font-size:12.5px}}
.roles{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px}
.roles a.chip{text-decoration:none;display:inline-block}
.roles a.chip[aria-current]{background:var(--ink);border-color:var(--ink);color:#fff}
.lay{margin-bottom:34px}.lay h2{font-size:clamp(18px,2.4vw,24px);max-width:none}
.lay h2 span{font-family:var(--body);font-weight:400;font-size:15px;color:var(--ink2);margin-left:6px}
.lay p.muted{margin:8px 0 0}.lay .tblwrap{margin-top:14px}
.row2{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}
@media (max-width:520px){.row2 .btn{flex:1 1 100%;justify-content:center}}
`;
const js = `/* сторінки вакансій за ролями: зібрано tools/build-rynok-roles.mjs */
(function(){
  var ev=function(n){try{window.clarity&&window.clarity("event",n)}catch(e){}};
  ev("role_page");
  var n=document.getElementById("nav"),b=document.getElementById("burger");
  if(n&&b){var set=function(o){n.classList.toggle("open",o);b.setAttribute("aria-expanded",o)};b.onclick=function(){set(!n.classList.contains("open"))};n.addEventListener("click",function(e){if(e.target.closest("a"))set(false)})}
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ev]");if(a)ev(a.getAttribute("data-ev"));var s=e.target.closest&&e.target.closest("[data-sv]");if(s)ev("survey_click")});
})();
`;

/* ── збірка ── */
const manifestPath = 'tools/rynok-manifest.json';
const old = fs.existsSync(path.join(ROOT, manifestPath)) ? JSON.parse(read(manifestPath)) : { roles: {} };
// Сторінки ролей, яких більше немає в переліку ролей, прибираємо.
for (const slug of Object.keys(old.roles)) if (!ROLES.some(r => r.slug === slug)) fs.rmSync(path.join(ROOT, 'rynok', slug), { recursive: true, force: true });
const manifest = { snapshot: snapISO, roles: {} };
write('rynok/roles.css', css.trim() + '\n' + extraCss);
write('rynok/roles.js', js);
for (const role of ROLES) {
  const list = rows.filter(r => role.rx.test(r.title));
  manifest.roles[role.slug] = list.length;
  write(`rynok/${role.slug}/index.html`, page(role, list));
}
write(manifestPath, JSON.stringify(manifest, null, 1) + '\n');

/* ── головна консалтингу: у блоці про ринок стільки крапок, скільки зараз оголошень, жовті шукають C-suite ── */
const homePath = HOME === '/' ? 'index.html' : HOME.replace(/^\/|\/$/g, '') + '/index.html';
const total = rows.length, csuite = rows.filter(r => r.layer === 0).length, sp = n => String(n).replace(/\B(?=(\d{3})+$)/g, '&nbsp;');
const home0 = read(homePath), home1 = home0
  .replace(/data-market data-n="\d+" data-c="\d+"/, `data-market data-n="${total}" data-c="${csuite}"`)
  .replace(/(<span data-ry="n">)[^<]*/, `$1${sp(total)}`).replace(/(<span data-ry="c">)[^<]*/, `$1${sp(csuite)}`);
if (home1 !== home0) write(homePath, home1);
const urlCount = writeSitemap(ROOT);
console.log(`зріз ${snapISO}; ролі: ${Object.entries(manifest.roles).map(([s, n]) => s + ' ' + n).join(', ')}; адрес у sitemap ${urlCount}`);
