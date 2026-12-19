#!/usr/bin/env python3
"""Збирає сторінки форматів консалтингу, розбори й діагностику.

    python3 tools/pages/build.py [YYYY-MM-DD]

Стилі бере зі сторінки консалтингу (її <style>) і кладе в /main/kit.css разом із
доповненнями для цих сторінок, тому вигляд лишається спільним. Адреси й дати
пише в tools/pages-manifest.json, звідки їх читає tools/sitemap.mjs.
Дата сторінки в sitemap змінюється лише тоді, коли змінився її зміст.
Адреси сторінки консалтингу і групи читає з tools/site.json.
"""
import datetime, hashlib, json, os, re, subprocess, sys, urllib.parse

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = 'https://koniev.com.ua'
TODAY = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
TG_URL = 'https://t.me/konevkonev'
LI_URL = 'https://www.linkedin.com/in/nikita-koniev-7ba4ba2a9/'

CFG = json.load(open(os.path.join(ROOT, 'tools/site.json'), encoding='utf-8'))
HOME, CLUB = CFG['consulting'], CFG['club']  # адреси сторінки консалтингу і групи
HOME_SRC = 'index.html' if HOME == '/' else HOME.strip('/') + '/index.html'
main = open(os.path.join(ROOT, HOME_SRC), encoding='utf-8').read()
main_css = main[main.index('<style>') + 7: main.index('</style>')]
CLARITY = re.search(r'<script>\(function\(c,l,a,r,i,t,y\).*?</script>', main, re.S).group(0)
TG = re.search(r'<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M16\.906.*?</svg>', main, re.S).group(0)
LI = re.search(r'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20\.447.*?</svg>', main, re.S).group(0)
AR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12.5 5.5 19 12l-6.5 6.5"/></svg>'

PAGE_CSS = r"""
/* ---------- сторінки форматів, розборів і діагностики ---------- */
.crumbs{display:flex;flex-wrap:wrap;gap:4px 10px;margin-bottom:clamp(14px,3.6vw,22px);font-size:.9375rem;line-height:1.4;color:#A9B7AF}
.crumbs a{color:var(--fog)}
.phero{padding-top:clamp(20px,5vw,44px)}
.phero h1{max-width:16em;font-size:clamp(2.25rem,9.4vw,4rem);font-weight:700;line-height:1.04;letter-spacing:-.024em;text-wrap:balance}
.phero .lead{max-width:31em}
.doc{display:grid;gap:clamp(44px,10vw,80px);margin-top:clamp(44px,10vw,80px)}
.doc>*{min-width:0}
.paper .ex-tbl thead th{white-space:normal;vertical-align:bottom;line-height:1.25}
.blk>h2{margin-bottom:clamp(14px,3.4vw,22px);font-size:clamp(1.75rem,7.2vw,2.5rem);line-height:1.06}
.blk>p,.blk>ul,.blk>ol{max-width:36em;color:var(--fog);text-wrap:pretty}
.blk>p+p,.blk>p+ul,.blk>ul+p{margin-top:14px}
.blk b{font-weight:700;color:var(--paper)}
.blk a{color:var(--paper)}
.ul{display:grid;gap:10px}
.ul li{position:relative;padding-left:26px}
.ul li::before{content:"";position:absolute;left:2px;top:.58em;width:10px;height:10px;border-radius:50%;background:var(--clay)}
.steps{display:grid;gap:10px;max-width:none!important;counter-reset:s}
.steps li{counter-increment:s;position:relative;padding:20px 22px 22px 68px;border-radius:var(--r);background:var(--raise);color:var(--fog)}
.steps li::before{content:counter(s);position:absolute;left:20px;top:19px;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--sun);color:var(--navy);font-weight:740}
.steps b{display:block;margin-bottom:4px;font-size:1.1875rem;line-height:1.2}
.paper{max-width:42em;padding:clamp(20px,2.6vw,34px);border-radius:var(--r);background:var(--paper);color:var(--ink)}
.paper h3{font-stretch:87.5%;font-size:clamp(1.5rem,6.2vw,1.875rem);font-weight:720;line-height:1.1;letter-spacing:-.018em;text-wrap:balance}
.paper p,.paper li{color:var(--ink-2)}
.paper>p{margin-top:14px}
.paper b{color:var(--ink)}
.paper a{color:var(--ink)}
.paper .ul{margin-top:14px}
.paper .ul li::before{background:#B4572D}
.paper .fine{color:#5B635C}
.end h2{margin-bottom:clamp(12px,3vw,18px);font-size:clamp(2rem,8.4vw,3.25rem)}
.end .lead{max-width:31em;margin-top:0}
/* діагностика */
.dg{display:grid;gap:14px}
.dg-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 10px}
.dg-row>span{grid-column:1/-1;font-weight:700;line-height:1.3;color:var(--ink)}
.dg-row small{display:block;font-weight:400;font-size:.875rem;line-height:1.35;color:#5B635C}
.dg-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;font-size:.9375rem;font-weight:700;color:#5B635C}
.dg input{width:100%;min-height:52px;padding:0 14px;border:1.5px solid #B9B2A3;border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-variant-numeric:lining-nums}
.dg input:focus{outline:2.5px solid var(--ink);outline-offset:1px;border-color:var(--ink)}
.dg-act{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin-top:6px}
.dg-act .btn{cursor:pointer;font-family:inherit}
.lnk{padding:10px 0;border:0;background:none;color:var(--ink-2);font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}
.dg-out{margin-top:clamp(20px,5vw,28px);padding-top:clamp(20px,5vw,28px);border-top:1px solid #DCD4C4}
.dg-out[hidden]{display:none}
.dg-out .ex-tbl td{padding-left:10px}
.dg-out .ex-tbl{font-size:1rem}
.neg{color:#A3321C}
@media (min-width:1000px){.steps{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.steps-1{grid-template-columns:minmax(0,42em)}}
"""
kit = main_css + PAGE_CSS
KIT_V = hashlib.sha1(kit.encode()).hexdigest()[:8]


def esc(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')


def tg(text):
    return TG_URL + '?text=' + urllib.parse.quote(text)


def term(slug, label):
    return f'<a href="/business/{slug}/">{label}</a>'


def card(href, k, h, p):
    return f'<a class="card" href="{href}"><span class="card-k">{k}</span><h3>{h}</h3><p>{p}</p></a>'


def ld(nodes):
    return json.dumps({'@context': 'https://schema.org', '@graph': nodes}, ensure_ascii=False)


def shell(p):
    """p: path, title, desc, crumbs [(href,label)], eyebrow, h1, lead, body, end_h, tg_text, ld, script"""
    url = SITE + p['path']
    crumbs = [(HOME, 'Нікіта Конєв')] + p.get('crumbs', [])
    crumb_html = ' <span aria-hidden="true">/</span> '.join(f'<a href="{h}">{l}</a>' for h, l in crumbs)
    crumb_ld = {'@type': 'BreadcrumbList', '@id': url + '#crumbs', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': l, 'item': SITE + h} for i, (h, l) in enumerate(crumbs)] + [
        {'@type': 'ListItem', 'position': len(crumbs) + 1, 'name': p['h1_plain']}]}
    person = {'@type': 'Person', '@id': SITE + '/#nikita', 'name': 'Нікіта Конєв', 'url': SITE + HOME, 'sameAs': [LI_URL]}
    nodes = p['ld'](url) + [crumb_ld, person]
    tg_href = tg(p['tg_text'])
    return f'''<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(p['title'])}</title>
<meta name="description" content="{esc(p['desc'])}">
<link rel="canonical" href="{url}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#17231E">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="article">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="Нікіта Конєв">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(p['title'])}">
<meta property="og:description" content="{esc(p['desc'])}">
<meta property="og:image" content="{SITE}/main/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/main/favicon.ico" sizes="48x48">
<link rel="icon" href="/main/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/main/apple-touch-icon.png">
<link rel="preload" href="/main/fixel.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/main/kit.css?v={KIT_V}">
<script>document.documentElement.className='js'</script>
{CLARITY}
<script type="application/ld+json">{ld(nodes)}</script>
</head>
<body>
<a class="skip" href="#zmist">Перейти до змісту</a>
<header class="top">
  <div class="wrap top-in">
    <a class="top-name" href="{HOME}">Нікіта Конєв</a>
    <nav class="top-nav" aria-label="Розділи сайту">
      <a href="{HOME}#konsalting">Консалтинг</a>
      <a href="{HOME}#poza-rolliu">Поза роллю</a>
      <a href="{HOME}#instrumenty">Інструменти</a>
      <a href="{HOME}#pro-mene">Про мене</a>
    </nav>
    <a class="top-cta" href="#kontakt">Написати</a>
  </div>
</header>
<main id="zmist">
<section class="phero">
  <div class="wrap">
    <nav class="crumbs" aria-label="Шлях">{crumb_html}</nav>
    <p class="kick">{p['eyebrow']}</p>
    <h1>{p['h1']}</h1>
    <p class="lead">{p['lead']}</p>
  </div>
</section>
<div class="wrap doc">
{p['body']}
</div>
<section class="sec end contact" id="kontakt">
  <div class="wrap">
    <h2>{p['end_h']}</h2>
    <p class="lead">{p.get('end_p', 'Напишіть у&nbsp;Telegram або LinkedIn: хто ви і&nbsp;яке рішення зараз перед вами. Відповідаю сам. Вартість залежить від формату й&nbsp;обсягу роботи, тому називаю її після першої розмови.')}</p>
    <div class="cta">
      <a class="bb bb-clay" href="{tg_href}" rel="noopener" data-ev="page_telegram">{TG}Написати в Telegram</a>
      <a class="bb bb-line" href="{LI_URL}" rel="noopener" data-ev="page_linkedin">{LI}Написати в LinkedIn</a>
    </div>
    <p class="follow">Ще не час писати? Нові розбори публікую в&nbsp;LinkedIn: <a href="{LI_URL}" rel="noopener" data-ev="page_follow">стежити</a>.</p>
  </div>
</section>
</main>
<footer class="foot">
  <div class="wrap">
    <nav class="foot-nav" aria-label="Інші сторінки сайту">
      <a href="{HOME}">Консалтинг</a>
      <a href="/audyt-biznesu/">Аудит бізнесу</a>
      <a href="/audyt-viddilu-prodazhiv/">Аудит відділу продажів</a>
      <a href="/stratehichna-sesiia/">Стратегічна сесія</a>
      <a href="/rozbory/">Розбори</a>
      <a href="/diagnostyka/">Діагностика бізнесу</a>
      <a href="{CLUB}">Група «Поза роллю»</a>
      <a href="/rynok/">Ринок керівних вакансій</a>
      <a href="/business/">Квіз і словник</a>
    </nav>
    <span>ФОП Конєв Нікіта Сергійович, 2026</span>
    <a href="/privacy.html">Політика конфіденційності</a>
    <span>Сторінка збирає знеособлену статистику відвідувань через Microsoft Clarity.</span>
  </div>
</footer>
<div class="bar">
  <a class="bar-main" href="{tg_href}" rel="noopener" data-ev="bar_telegram">{TG}<span>Написати в Telegram</span></a>
  <a class="bar-li" href="{LI_URL}" rel="noopener" aria-label="LinkedIn Нікіти Конєва" data-ev="bar_linkedin">{LI}</a>
</div>
<script>
(function(){{
  var d=document,w=window;
  w.kev=function(n){{try{{if(w.clarity)w.clarity('event',n)}}catch(e){{}}}};
  d.addEventListener('click',function(e){{var a=e.target.closest&&e.target.closest('[data-ev]');if(a)w.kev(a.getAttribute('data-ev'))}});
  var bar=d.querySelector('.bar'),end=d.querySelector('#kontakt .cta');
  if('IntersectionObserver' in w&&bar&&end)new IntersectionObserver(function(en){{bar.classList.toggle('off',en[0].isIntersecting)}},{{rootMargin:'0px 0px -90px 0px'}}).observe(end);
}})();
</script>
{p.get('script', '')}
</body>
</html>
'''


def blk(h2, inner):
    return f'<section class="blk"><h2>{h2}</h2>\n{inner}\n</section>'


def ul(items):
    return '<ul class="ul">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'


def steps(items, one=False):
    return f'<ol class="steps{" steps-1" if one else ""}">' + ''.join(f'<li><b>{b}</b>{t}</li>' for b, t in items) + '</ol>'


def table(head, rows, sums=()):
    th = ('<thead><tr>' + ''.join(f'<th scope="col">{h}</th>' for h in head) + '</tr></thead>') if head else ''
    body = ''.join(f'<tr{" class=\"sum\"" if i in sums else ""}><th scope="row">{r[0]}</th>' + ''.join(f'<td>{c}</td>' for c in r[1:]) + '</tr>' for i, r in enumerate(rows))
    return f'<table class="ex-tbl">{th}<tbody>{body}</tbody></table>'


FINE = '<p class="fine">Навчальний приклад, дані умовні.</p>'
COST = 'Назву її після першої розмови, коли зрозумію задачу.'


def service_ld(name, desc):
    def f(url):
        return [{'@type': 'WebPage', '@id': url, 'url': url, 'name': name, 'description': desc, 'inLanguage': 'uk',
                 'dateModified': TODAY, 'isPartOf': {'@id': SITE + '/#site'}, 'breadcrumb': {'@id': url + '#crumbs'},
                 'about': {'@id': url + '#service'}},
                {'@type': 'Service', '@id': url + '#service', 'name': name, 'description': desc, 'url': url,
                 'serviceType': 'Бізнес-консалтинг', 'provider': {'@id': SITE + '/#nikita'},
                 'areaServed': {'@type': 'Country', 'name': 'Україна'}}]
    return f


def article_ld(name, desc):
    def f(url):
        return [{'@type': 'Article', '@id': url, 'url': url, 'headline': name, 'description': desc, 'inLanguage': 'uk',
                 'datePublished': '2026-12-18', 'dateModified': TODAY, 'author': {'@id': SITE + '/#nikita'},
                 'publisher': {'@id': SITE + '/#nikita'}, 'isPartOf': {'@id': SITE + '/#site'},
                 'image': SITE + '/main/og.jpg', 'mainEntityOfPage': url}]
    return f


def page_ld(name, desc):
    def f(url):
        return [{'@type': 'WebPage', '@id': url, 'url': url, 'name': name, 'description': desc, 'inLanguage': 'uk',
                 'dateModified': TODAY, 'isPartOf': {'@id': SITE + '/#site'}, 'author': {'@id': SITE + '/#nikita'},
                 'breadcrumb': {'@id': url + '#crumbs'}}]
    return f


PAGES = []
CONS = (HOME + '#konsalting', 'Консалтинг')

# ------------------------------------------------------------ аудит бізнесу
t = 'Аудит бізнесу: де компанія втрачає гроші · Нікіта Конєв'
dsc = 'Управлінський аудит бізнесу для власників і CEO: звіряю фінансовий звіт, рекламні витрати й продажі в CRM, показую, де губиться маржа, і даю план на 90 днів.'
PAGES.append(dict(
    path='/audyt-biznesu/', title=t, desc=dsc, crumbs=[CONS], eyebrow='Формат консалтингу', h1='Аудит бізнесу', h1_plain='Аудит бізнесу',
    lead='Продажі ростуть, а&nbsp;грошей наприкінці місяця не більшає. Клієнт дорожчає, конверсія падає. Аудит показує, де саме бізнес втрачає гроші і&nbsp;з&nbsp;чого почати.',
    body='\n'.join([
        blk('Коли потрібен аудит', ul([
            'Продажі не ростуть або кожен новий клієнт обходиться дорожче за попереднього.',
            'Продажі ростуть, а&nbsp;прибуток стоїть на місці.',
            'Цифр багато, але не видно, де бізнес заробляє, а&nbsp;де втрачає.',
            'Попереду велике рішення: збільшити рекламний бюджет, найняти директора чи відкрити новий напрям.'])),
        blk('Що я&nbsp;роблю', steps([
            ('Звіряю цифри', 'Фінансовий звіт, рекламні витрати й&nbsp;продажі в&nbsp;CRM за той самий період. Шукаю місця, де вони не сходяться.'),
            ('Розмовляю з&nbsp;людьми', 'З&nbsp;вами та керівниками напрямів: як ухвалюють рішення і&nbsp;хто за що відповідає.'),
            ('Рахую', f'Скільки лишається з&nbsp;продажу після {term("postiini-y-zminni-vytraty", "змінних витрат")} і&nbsp;витрат на залучення. Окремо за каналами.'),
            ('Показую результат', 'Розрахунок, висновки і&nbsp;план на 90 днів: що перевірити, хто відповідає і&nbsp;яке рішення ухвалити наприкінці.')])),
        blk('Фрагмент аудиту',
            '<div class="paper"><h3>Чи окупилися ще 24 продажі?</h3>'
            '<p>Бюджет на залучення збільшили на 300&nbsp;000&nbsp;грн. Холодних заявок стало на 600 більше, 4% із них купили.</p>'
            + table(None, [('24 продажі по 10&nbsp;000&nbsp;грн після змінних витрат', '+240&nbsp;000&nbsp;грн'),
                           ('Додатковий бюджет на залучення', '−300&nbsp;000&nbsp;грн'), ('Різниця', '−60&nbsp;000&nbsp;грн')], sums=(2,))
            + '<p>Кожен із цих 24 клієнтів поки що приносить 2&nbsp;500&nbsp;грн збитку. <b>Бюджет я&nbsp;не збільшував би,</b> доки не з’ясую, чи покривають цю суму повторні покупки й&nbsp;за який час.</p>'
            + ul(['<b>За 30 днів.</b> Аналітик звіряє перші оплати й&nbsp;повернення з&nbsp;CRM за каналами. Фінансовий директор перевіряє змінні витрати.',
                  '<b>За 60 днів.</b> Маркетинг тестує менший бюджет на окремій аудиторії. Порівнюємо вартість залучення й&nbsp;обсяг продажів.',
                  f'<b>За 90 днів.</b> Перевіряємо повторні платежі клієнтів із тесту. CEO вирішує, чи повертати бюджет: за фактичною маржею і&nbsp;{term("strok-okupnosti", "строком окупності")}.'])
            + FINE + '</div>'),
        blk('Що підготувати', '<p>Для першої розмови досить описати ситуацію. Для аудиту знадобляться:</p>' + ul([
            'знеособлені дані з&nbsp;CRM;', 'звіт про доходи й&nbsp;витрати;', 'бюджет маркетингу;', 'план продажів за той самий період.'])),
        blk('Скільки коштує', f'<p>Вартість залежить від обсягу: скільки напрямів, каналів і&nbsp;даних треба розібрати. {COST}</p>'),
        blk('Поруч', '<div class="cards cards-3">'
            + card('/audyt-viddilu-prodazhiv/', 'Формат', 'Аудит відділу продажів', 'Якщо питання саме до продажів: воронка, менеджери, канали, мотивація.')
            + card('/diagnostyka/', 'Інструмент · 5 хвилин', 'Діагностика бізнесу', 'Порахуйте самі, чи окупає перша покупка залучення клієнта.')
            + card('/rozbory/', 'Приклади', 'Розбори', 'Чотири ситуації з цифрами: конверсія, знижка, план, окупність.') + '</div>'),
    ]),
    end_h='Що у вас не сходиться?', tg_text='Добрий день, Нікіто! Хочу обговорити аудит бізнесу.', ld=service_ld('Аудит бізнесу', dsc)))

# ------------------------------------------------------------ аудит відділу продажів
t = 'Аудит відділу продажів: чому план не виконується · Нікіта Конєв'
dsc = 'Аудит відділу продажів для власників, CEO і комерційних директорів: воронка по кроках, менеджери, канали, мотивація. На виході гіпотези з метриками і план на 90 днів.'
PAGES.append(dict(
    path='/audyt-viddilu-prodazhiv/', title=t, desc=dsc, crumbs=[CONS], eyebrow='Формат консалтингу', h1='Аудит відділу продажів', h1_plain='Аудит відділу продажів',
    lead='План не виконується, а&nbsp;причину кожен називає свою: погані заявки, слабкі менеджери, дорогий продукт. Аудит показує, на якому кроці воронки губляться гроші.',
    body='\n'.join([
        blk('Що я&nbsp;перевіряю', steps([
            ('Воронку по кроках', f'{term("konversiia", "Конверсію")} кожного кроку від заявки до оплати і&nbsp;ціну одного відсоткового пункту в&nbsp;грошах. Так видно, який крок лагодити першим.'),
            ('Менеджерів', 'Розрив між сильними і&nbsp;слабкими. Рахую, що зміниться, якщо більшість заявок оброблятимуть на рівні сильних.'),
            ('Канали', f'Ціну заявки, конверсію, {term("cac", "вартість залучення")} й&nbsp;окупність кожного каналу. Буває, що найдешевші заявки виходять найдорожчими в&nbsp;перерахунку на оплату.'),
            ('Довжину воронки і&nbsp;швидкість', f'Скільки кроків проходить клієнт і&nbsp;{term("shvydkist-vidpovidi-na-lid", "як швидко йому відповідають")} після заявки.'),
            ('Ролі й&nbsp;мотивацію', f'Хто за який крок відповідає і&nbsp;до яких показників прив’язана {term("bonusna-skhema", "бонусна схема")}.'),
            ('Якість розмов', 'Як оцінюють дзвінки й&nbsp;зустрічі і&nbsp;чи пов’язана ця оцінка з&nbsp;конверсією.')])),
        blk('Що ви отримуєте', ul([
            f'Розрахунок {term("voronka-prodazhiv", "воронки")} по кроках у&nbsp;грошах.',
            'Перелік гіпотез. У&nbsp;кожної є&nbsp;метрика, яка її підтверджує або спростовує.',
            'План на 90 днів: що перевіряємо першим і&nbsp;хто відповідає.'])),
        blk('Звідки в&nbsp;мене цей досвід',
            '<p>Як директор з&nbsp;продажів великої EdTech-компанії керував <b>командою 1&nbsp;500 людей:</b> три роки поспіль подвоював виручку, оптимізував витрати й&nbsp;утричі скоротив плинність. Починав із першої лінії продажів: за шість років виростив її з&nbsp;нуля до 500 людей.</p>'
            '<p>Запускав контроль якості розмов і&nbsp;показав, що його оцінка пов’язана з&nbsp;конверсією. Будував дерево метрик, яке зв’язує показники продажів із бюджетами й&nbsp;бонусами.</p>'),
        blk('Що підготувати', '<p>Вивантаження з&nbsp;CRM за три місяці: заявки, кроки воронки, оплати, менеджери й&nbsp;канали. Ще знадобляться план продажів і&nbsp;схема бонусів.</p>'),
        blk('Скільки коштує', f'<p>Вартість залежить від розміру відділу й&nbsp;кількості каналів. {COST}</p>'),
        blk('Поруч', '<div class="cards cards-3">'
            + card('/rozbory/plan-85/', 'Розбір', 'План виконано на 85%', 'Слабка команда чи нереальний план: розкладаю недобір на заявки, конверсію і&nbsp;чек.')
            + card('/audyt-biznesu/', 'Формат', 'Аудит бізнесу', 'Якщо питання ширше за продажі: економіка, маркетинг, управління.')
            + card('/business/komanda/', 'Інструмент · для команди', 'Командний квіз', 'Десять запитань, які показують, де керівники розуміють цифри по-різному.') + '</div>'),
    ]),
    end_h='Де у вас губляться продажі?', tg_text='Добрий день, Нікіто! Хочу обговорити аудит відділу продажів.', ld=service_ld('Аудит відділу продажів', dsc)))

# ------------------------------------------------------------ стратегічна сесія
t = 'Стратегічна сесія для команди керівників · Нікіта Конєв'
dsc = 'Стратегічна сесія і ретроспектива для команди керівників: домовитися про ціль, пріоритети й відповідальних так, щоб план виконали.'
PAGES.append(dict(
    path='/stratehichna-sesiia/', title=t, desc=dsc, crumbs=[CONS], eyebrow='Формат консалтингу', h1='Стратегічна сесія для команди', h1_plain='Стратегічна сесія для команди',
    lead='Потрібна стратегія на рік, яку команда справді виконає. На сесії керівники домовляються про ціль, пріоритети й&nbsp;відповідальних.',
    body='\n'.join([
        blk('Коли потрібна сесія', ul([
            'Команда має домовитися про план на рік або квартал.',
            'Керівники напрямів по-різному розуміють, що зараз головне.',
            'Після складного періоду треба розібрати, що спрацювало, а&nbsp;що ні. Це ретроспектива.'])),
        blk('Як це відбувається', steps([
            ('До сесії', 'Розмовляю з&nbsp;власником або CEO і&nbsp;звіряю цифри заздалегідь, щоб на сесії сперечалися про рішення.'),
            ('На сесії', 'Веду розмову так, щоб команда дійшла до рішень: яка ціль, що робимо першим, від чого відмовляємося, хто відповідає.'),
            ('Після', 'Фіксую домовленості письмово: рішення, відповідальні, строки.')])),
        blk('Мій досвід', f'<p>У великій EdTech-компанії вів річні, квартальні й&nbsp;тижневі цикли планування, проводив стратегічні сесії, воркшопи й&nbsp;ретроспективи для всієї компанії.</p>'
            f'<p>Що таке стратегічна сесія і&nbsp;чим вона відрізняється від наради, пояснює {term("stratehichna-sesiia", "стаття у словнику")}.</p>'),
        blk('Скільки коштує', f'<p>Вартість залежить від розміру команди й&nbsp;обсягу підготовки. {COST}</p>'),
        blk('Перед сесією', '<div class="cards">'
            + card('/business/komanda/', 'Інструмент · для команди', 'Командний квіз', 'Дайте керівникам ті самі десять запитань і&nbsp;подивіться, де відповіді розходяться. На сесії обговорите саме це.')
            + card(HOME + '#konsalting', 'Консалтинг', 'Інші формати', 'Аудит бізнесу, консультації та робота едвайзером.') + '</div>'),
    ]),
    end_h='Про що має домовитися ваша команда?', tg_text='Добрий день, Нікіто! Хочу обговорити стратегічну сесію для команди.', ld=service_ld('Стратегічна сесія для команди', dsc)))

# ------------------------------------------------------------ розбори
ROZ = ('/rozbory/', 'Розбори')
R = []


def rozbir(slug, h1, lead, body, dsc, card_p):
    R.append((slug, h1, card_p))
    PAGES.append(dict(
        path=f'/rozbory/{slug}/', title=next(h1 + x for x in (' · Розбір Нікіти Конєва', ' · Розбір', '') if len(h1 + x) <= 68), desc=dsc, crumbs=[ROZ], eyebrow='Розбір', h1=h1, h1_plain=h1, lead=lead,
        body=body, end_h='Розберемо ваші цифри?', tg_text=f'Добрий день, Нікіто! Прочитав розбір «{h1}». Хочу розібрати свої цифри.', ld=article_ld(h1, dsc)))


rozbir('konversiia-vpala', 'Конверсія впала з&nbsp;12% до&nbsp;9%. Кого звільняти?'.replace('&nbsp;', ' '),
       'Маркетинг привів більше заявок. Відділ продажів каже, що вони гірші. Власник уже шукає нового комерційного директора.',
       '\n'.join([
           blk('Що я&nbsp;перевіряю спершу', '<p>Звідки прийшли нові заявки. Записи розмов і&nbsp;навантаження на відділ лишаю на другий крок: спершу треба порівняти схожі заявки між собою.</p>'),
           blk('Цифри', '<div class="paper"><h3>Продажів стало на 20% більше</h3>'
               + table(['Заявки', 'Було', 'Стало'], [('Теплі, купують 20%', '500', '500'), ('Холодні, купують 4%', '500', '1&nbsp;100'), ('Продажі', '120', '144'), ('Конверсія', '12%', '9%')], sums=(2, 3))
               + '<p>І&nbsp;теплі, і&nbsp;холодні заявки купують так само, як раніше. Загальну конверсію знизили 600 нових холодних заявок, а&nbsp;продажів стало на 24 більше. <b>Підстав когось звільняти в&nbsp;цих цифрах я&nbsp;не бачу.</b></p>' + FINE + '</div>'),
           blk('Чи окупилися ці 24 продажі', '<div class="paper">'
               + table(None, [('24 продажі по 10&nbsp;000&nbsp;грн після змінних витрат', '+240&nbsp;000&nbsp;грн'), ('Додатковий бюджет на залучення', '−300&nbsp;000&nbsp;грн'), ('Різниця', '−60&nbsp;000&nbsp;грн')], sums=(2,))
               + '<p>Кожен із цих 24 клієнтів поки що приносить 2&nbsp;500&nbsp;грн збитку. <b>Бюджет я&nbsp;не збільшував би,</b> доки не з’ясую, чи покривають цю суму повторні покупки й&nbsp;за який час.</p></div>'),
           blk('Що з&nbsp;цього випливає', f'<p>Середня {term("konversiia", "конверсія")} нічого не каже про роботу відділу, поки не видно, з&nbsp;яких заявок вона складається. Спершу розкладіть її за джерелами, потім рахуйте {term("ltv-cac-i-strok-okupnosti", "окупність")} приросту.</p>'),
       ]),
       'Конверсія впала з 12% до 9%, а продажів побільшало. Розбір на цифрах: як склад заявок змінює середню конверсію і чи окупився приріст бюджету.',
       'Склад заявок змінює середню конверсію сильніше, ніж робота менеджерів.')

rozbir('znyzhka-20', 'Знижка 20% підняла продажі на 30%. Ми заробили більше?',
       'Акція закінчилась, виручка зросла, відділ продажів святкує. Власник просить повторити наступного місяця.',
       '\n'.join([
           blk('Що я&nbsp;перевіряю спершу', f'<p>Скільки лишається з&nbsp;одного продажу після змінних витрат: до знижки і&nbsp;з&nbsp;нею. Знижка зменшує ціну, а&nbsp;витрати на товар лишаються ті самі, тому {term("znyzhka-i-marzha", "маржа падає швидше за ціну")}.</p>'),
           blk('Цифри', '<div class="paper"><h3>Виручка +4%, маржа −35%</h3>'
               + table(['', 'Без знижки', 'Зі знижкою'], [('Ціна', '10&nbsp;000&nbsp;грн', '8&nbsp;000&nbsp;грн'), ('Змінні витрати на продаж', '6&nbsp;000&nbsp;грн', '6&nbsp;000&nbsp;грн'), ('Лишається з&nbsp;продажу', '4&nbsp;000&nbsp;грн', '2&nbsp;000&nbsp;грн'), ('Продажі', '100', '130'), ('Виручка', '1&nbsp;000&nbsp;000&nbsp;грн', '1&nbsp;040&nbsp;000&nbsp;грн'), ('Маржа за місяць', '400&nbsp;000&nbsp;грн', '260&nbsp;000&nbsp;грн')], sums=(4, 5))
               + '<p>З&nbsp;кожного продажу тепер лишається вдвічі менше. <b>Щоб заробити ті самі 400&nbsp;000&nbsp;грн, треба продати 200 одиниць:</b> удвічі більше, ніж до акції. Продали 130.</p>' + FINE + '</div>'),
           blk('Що я&nbsp;перевірив би далі', ul([
               'Чи повертаються клієнти, які прийшли за знижкою, і&nbsp;чи купують потім за повну ціну.',
               'Скільки з&nbsp;них купили б&nbsp;і&nbsp;без знижки: порівняйте з&nbsp;продажами такого самого місяця без акції.',
               f'За якого зростання продажів акція виходить у&nbsp;нуль. Це {term("tochka-bezzbytkovosti", "точка беззбитковості")} акції, і&nbsp;її варто знати до запуску.'])),
       ]),
       'Знижка 20% дала +30% продажів і +4% виручки, а маржа впала на 35%. Розбір на цифрах: скільки треба продати, щоб знижка окупилася.',
       'Виручка зросла на 4%, маржа впала на 35%. Скільки треба продати, щоб акція окупилася.')

rozbir('plan-85', 'План продажів виконано на 85%. Слабка команда чи нереальний план?',
       'Квартал закрито з&nbsp;недобором півтора мільйона. Власник хоче міняти керівника відділу продажів.',
       '\n'.join([
           blk('Що я&nbsp;перевіряю спершу', f'<p>Із чого складався план. Виручка тут дорівнює заявкам, помноженим на конверсію і&nbsp;{term("serednii-chek", "середній чек")}. Порівнюю {term("biudzhet-i-plan-fakt", "план і факт")} за кожним множником окремо.</p>'),
           blk('Цифри', '<div class="paper"><h3>Недобір дали заявки</h3>'
               + table(['', 'План', 'Факт'], [('Заявки', '2&nbsp;000', '1&nbsp;600'), ('Конверсія в&nbsp;оплату', '10%', '10,5%'), ('Середній чек', '50&nbsp;000&nbsp;грн', '50&nbsp;600&nbsp;грн'), ('Продажі', '200', '168'), ('Виручка', '10,0&nbsp;млн&nbsp;грн', '8,5&nbsp;млн&nbsp;грн')], sums=(3, 4))
               + '<p>Відділ продажів спрацював краще за план: і&nbsp;конверсія, і&nbsp;чек вищі. Заявок прийшло на 400 менше. <b>Якби їх було 2&nbsp;000, за фактичної конверсії й&nbsp;чека виручка склала б&nbsp;10,6&nbsp;млн&nbsp;грн.</b></p>' + FINE + '</div>'),
           blk('Що я&nbsp;перевірив би далі', ul([
               'Звідки в&nbsp;плані взялося число 2&nbsp;000 і&nbsp;чи був під нього бюджет.',
               'Які канали недодали заявок і&nbsp;чому.',
               f'До чого прив’язані бонуси керівника продажів. Якщо до виручки, він відповідає за те, на що не впливає. Про це {term("plan-prodazhiv-i-kvota", "стаття про план продажів")}.'])),
       ]),
       'План продажів виконано на 85%. Розбір на цифрах: розкладаю недобір на заявки, конверсію і середній чек, щоб побачити, хто насправді відповідає.',
       'Розкладаю недобір на заявки, конверсію і чек. Відповідь часто не у відділі продажів.')

rozbir('ltv-cac', 'LTV утричі більший за CAC, а грошей на рахунку немає',
       'Юніт-економіка сходиться, компанія подвоює залучення. Через п’ять місяців нічим платити зарплату.',
       '\n'.join([
           blk('Що я&nbsp;перевіряю спершу', f'<p>Коли клієнт повертає гроші, витрачені на його залучення. Співвідношення {term("ltv", "LTV")} і&nbsp;{term("cac", "CAC")} каже, скільки бізнес заробить на клієнті за весь час. Коли саме прийдуть ці гроші, показує {term("strok-okupnosti", "строк окупності")}.</p>'),
           blk('Цифри', '<div class="paper"><h3>Клієнт окупається за шість місяців</h3>'
               + table(None, [('Залучення одного клієнта, платимо одразу', '9&nbsp;000&nbsp;грн'), ('Маржа з&nbsp;клієнта на місяць', '1&nbsp;500&nbsp;грн'), ('Клієнт лишається в&nbsp;середньому', '18 місяців'), ('LTV', '27&nbsp;000&nbsp;грн'), ('Строк окупності', '6 місяців')], sums=(3, 4))
               + '<p>Компанія залучала 100 клієнтів на місяць і&nbsp;вирішила залучати 200. Щомісяця вона платить на 900&nbsp;000&nbsp;грн більше, а&nbsp;кожна нова сотня клієнтів повертає по 150&nbsp;000&nbsp;грн на місяць.</p>'
               + table(['Місяць', 'За місяць, грн', 'Разом, грн'], [('1', '−750&nbsp;000', '−750&nbsp;000'), ('2', '−600&nbsp;000', '−1&nbsp;350&nbsp;000'), ('3', '−450&nbsp;000', '−1&nbsp;800&nbsp;000'), ('4', '−300&nbsp;000', '−2&nbsp;100&nbsp;000'), ('5', '−150&nbsp;000', '−2&nbsp;250&nbsp;000'), ('6', '0', '−2&nbsp;250&nbsp;000'), ('7', '+150&nbsp;000', '−2&nbsp;100&nbsp;000')], sums=(4, 5))
               + '<p><b>Зростання вдвічі потребує 2,25&nbsp;млн&nbsp;грн оборотних коштів.</b> Якщо їх немає, на п’ятий місяць буде касовий розрив, хоча кожен клієнт прибутковий.</p>' + FINE + '</div>'),
           blk('Що я&nbsp;перевірив би далі', ul([
               'Строк окупності за каналами: десь він три місяці, десь дев’ять.',
               'Чи можна брати передоплату за кілька місяців або річний тариф.',
               f'Скільки грошей потрібно на запланований темп зростання. Це рахують до запуску реклами. Про {term("kasovyi-rozryv", "касовий розрив")} є&nbsp;стаття у&nbsp;словнику.'])),
       ]),
       'LTV/CAC дорівнює 3, а компанії нічим платити зарплату. Розбір на цифрах: як строк окупності перетворює зростання на касовий розрив.',
       'Кожен клієнт прибутковий, а зростання вдвічі з’їдає 2,25 млн грн. Як це порахувати заздалегідь.')

t = 'Розбори: чотири управлінські ситуації на цифрах · Нікіта Конєв'
dsc = 'Розбори Нікіти Конєва: конверсія впала, знижка не окупилася, план виконано на 85%, LTV більший за CAC, а грошей немає. Кожна ситуація порахована на умовних цифрах.'
PAGES.append(dict(
    path='/rozbory/', title=t, desc=dsc, crumbs=[], eyebrow='Як я&nbsp;працюю з&nbsp;цифрами', h1='Розбори', h1_plain='Розбори',
    lead='Чотири ситуації, з&nbsp;якими власники приходять найчастіше. У&nbsp;кожній показую, що перевіряю спершу і&nbsp;який висновок дають цифри. Дані умовні.',
    body=blk('Ситуації', '<div class="cards">' + ''.join(card(f'/rozbory/{s}/', 'Розбір', h, p) for s, h, p in R) + '</div>')
    + '\n' + blk('Порахуйте свої цифри', '<div class="cards">'
                 + card('/diagnostyka/', 'Інструмент · 5 хвилин', 'Діагностика бізнесу', 'Введіть заявки, продажі й&nbsp;витрати за два періоди. Побачите, чи окупає перша покупка залучення клієнта.')
                 + card('/audyt-biznesu/', 'Формат консалтингу', 'Аудит бізнесу', 'Те саме на ваших реальних даних: із висновками і&nbsp;планом на 90 днів.') + '</div>'),
    end_h='Розберемо ваші цифри?', tg_text='Добрий день, Нікіто! Прочитав розбори. Хочу розібрати свої цифри.', ld=page_ld('Розбори', dsc)))

# ------------------------------------------------------------ діагностика
DG_FIELDS = [
    ('leads', 'Заявок від нових клієнтів', ''),
    ('sales', 'Перших покупок', 'скільки нових клієнтів заплатили'),
    ('rev', 'Виручка з&nbsp;цих покупок, грн', ''),
    ('vc', 'Змінні витрати на ці покупки, грн', 'собівартість, доставка, комісія за платіж'),
    ('acq', 'Витрати на залучення, грн', 'реклама, підрядники, частка витрат на продажі'),
]
dg_rows = ''.join(
    f'<div class="dg-row"><span id="l-{k}">{l}{f"<small>{h}</small>" if h else ""}</span>'
    f'<input name="a_{k}" inputmode="decimal" autocomplete="off" aria-labelledby="l-{k} h-a"><input name="b_{k}" inputmode="decimal" autocomplete="off" aria-labelledby="l-{k} h-b"></div>'
    for k, l, h in DG_FIELDS)
DG_JS = r"""<script>
(function(){
  var d=document,f=d.querySelector('[data-diag]');if(!f)return;
  var K=['leads','sales','rev','vc','acq'],out=d.querySelector('.dg-out'),KEY='diag_v1';
  function num(v){v=String(v==null?'':v).replace(/[\s\u00a0]/g,'').replace(',','.');if(v==='')return null;var n=parseFloat(v);return isFinite(n)&&n>=0?n:null}
  function fmt(n,dec){if(n==null||!isFinite(n))return '—';var neg=n<0;n=Math.abs(n);var s=n.toFixed(dec||0).split('.');s[0]=s[0].replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0');return (neg?'−':'')+s.join(',')}
  function grn(n){return n==null?'—':fmt(n)+'\u00a0грн'}
  function pct(n){return n==null?'—':fmt(n*100,1).replace(',0','')+'%'}
  function read(p){var o={};K.forEach(function(k){o[k]=num(f.elements[p+'_'+k].value)});return o}
  function calc(o){if(!o.sales||o.rev==null||o.vc==null||o.acq==null)return null;var m=o.rev-o.vc;return{o:o,conv:o.leads?o.sales/o.leads:null,check:o.rev/o.sales,mps:m/o.sales,cac:o.acq/o.sales,net:(m-o.acq)/o.sales,margin:m,total:m-o.acq}}
  function cls(n){return n!=null&&n<0?' class="neg"':''}
  function row(l,a,b,sum){return '<tr'+(sum?' class="sum"':'')+'><th scope="row">'+l+'</th><td>'+a+'</td><td>'+b+'</td></tr>'}
  function save(){try{var o={};[].forEach.call(f.elements,function(e){if(e.name)o[e.name]=e.value});localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}
  function load(){try{var o=JSON.parse(localStorage.getItem(KEY)||'{}');Object.keys(o).forEach(function(k){if(f.elements[k])f.elements[k].value=o[k]})}catch(e){}}
  var summary='';
  function render(user){
    var A=calc(read('a')),B=calc(read('b'));
    if(!B&&A){B=A;A=null}
    if(!B){out.hidden=true;if(user)d.querySelector('.dg-msg').textContent='Заповніть хоча б один період: покупки, виручку, змінні витрати й витрати на залучення.';return}
    d.querySelector('.dg-msg').textContent='';
    var h,ok=B.net>=0;
    h=ok?'Перша покупка окупає залучення':'Перша покупка не окупає залучення';
    var p=ok?'З кожного нового клієнта після залучення лишається <b>'+grn(B.net)+'</b>.':'Кожен новий клієнт поки що коштує бізнесу <b>'+grn(-B.net)+'</b>.';
    var na=A?null:'—';
    var t='<table class="ex-tbl"><thead><tr><th scope="col">Показник</th><th scope="col">'+(A?'Було':'')+'</th><th scope="col">'+(A?'Стало':'Період')+'</th></tr></thead><tbody>'+
      row('Конверсія в покупку',A?pct(A.conv):'',pct(B.conv))+
      row('Середній чек',A?grn(A.check):'',grn(B.check))+
      row('З покупки після змінних витрат',A?grn(A.mps):'',grn(B.mps))+
      row('Залучення клієнта',A?grn(A.cac):'',grn(B.cac))+
      row('Після залучення',A?'<span'+cls(A.net)+'>'+grn(A.net)+'</span>':'','<span'+cls(B.net)+'>'+grn(B.net)+'</span>',1)+
      row('Разом за період',A?'<span'+cls(A.total)+'>'+grn(A.total)+'</span>':'','<span'+cls(B.total)+'>'+grn(B.total)+'</span>',1)+'</tbody></table>';
    var inc='',checks=[];
    if(A){
      var ds=B.o.sales-A.o.sales,dm=B.margin-A.margin,da=B.o.acq-A.o.acq;
      if(ds>0&&da>0){var diff=dm-da;inc='<p>Покупок стало більше на '+fmt(ds)+'. Вони принесли '+grn(dm)+' після змінних витрат і коштували '+grn(da)+' на залучення. Різниця: <b'+cls(diff)+'>'+grn(diff)+'</b>, або '+grn(diff/ds)+' на кожного додаткового клієнта.</p>';
        if(diff<0)checks.push('Приріст бюджету не окупився першими покупками. Протестуйте менший бюджет на окремій аудиторії й порівняйте вартість залучення.')}
      if(A.conv!=null&&B.conv!=null&&B.conv<A.conv*0.97){checks.push(ds>0?'Конверсія знизилася, а покупок побільшало. Порівняйте склад заявок: можливо, зросла частка холодних.':'Конверсія й покупки знизилися разом. Порівняйте конверсію за каналами й менеджерами за обидва періоди.')}
      if(B.cac>A.cac*1.1)checks.push('Клієнт подорожчав на '+fmt((B.cac/A.cac-1)*100)+'%. Перевірте, які канали дали приріст витрат.');
      if(B.mps<A.mps*0.95)checks.push('З однієї покупки лишається менше, ніж раніше. Перевірте знижки й зміну змінних витрат.');
    }
    if(!ok)checks.unshift('Чи покривають повторні покупки '+grn(-B.net)+' на клієнта і за який час. Це строк окупності.');
    checks.push('Чи всі змінні витрати враховано: собівартість, доставку, комісії, повернення.');
    out.querySelector('.dg-res').innerHTML='<h3 tabindex="-1">'+h+'</h3><p>'+p+'</p>'+t+inc+'<p><b>Що перевірити далі</b></p><ul class="ul">'+checks.map(function(c){return '<li>'+c+'</li>'}).join('')+'</ul>';
    summary='Добрий день, Нікіто! Порахував у діагностиці: покупок '+fmt(B.o.sales)+', з покупки лишається '+grn(B.mps)+', залучення клієнта '+grn(B.cac)+', після залучення '+grn(B.net)+'. Хочу розібрати.';
    out.querySelector('[data-send]').href='https://t.me/konevkonev?text='+encodeURIComponent(summary.replace(/\u00a0/g,' '));
    out.hidden=false;
    if(user){try{out.querySelector('h3').focus({preventScroll:true})}catch(e){}out.scrollIntoView({behavior:'smooth',block:'nearest'});if(window.kev)kev(ok?'diag_result_ok':'diag_result_loss')}
  }
  f.addEventListener('submit',function(e){e.preventDefault();save();render(true)});
  f.addEventListener('input',function(){save();if(!out.hidden)render(false)});
  d.querySelector('[data-example]').addEventListener('click',function(){var ex={a_leads:'1 000',a_sales:'120',a_rev:'3 000 000',a_vc:'1 800 000',a_acq:'900 000',b_leads:'1 600',b_sales:'144',b_rev:'3 600 000',b_vc:'2 160 000',b_acq:'1 200 000'};Object.keys(ex).forEach(function(k){f.elements[k].value=ex[k]});save();render(true);if(window.kev)kev('diag_example')});
  d.querySelector('[data-clear]').addEventListener('click',function(){f.reset();try{localStorage.removeItem(KEY)}catch(e){}out.hidden=true;d.querySelector('.dg-msg').textContent=''});
  d.querySelector('[data-copy]').addEventListener('click',function(){var b=this;try{navigator.clipboard.writeText(summary.replace(/\u00a0/g,' ')).then(function(){b.textContent='Скопійовано';setTimeout(function(){b.textContent='Скопіювати текст'},1800)})}catch(e){}});
  load();if(calc(read('b'))||calc(read('a')))render(false);
})();
</script>"""
t = 'Діагностика бізнесу: чи окупається залучення клієнтів · калькулятор'
dsc = 'Безкоштовний калькулятор на 5 хвилин: введіть заявки, покупки й витрати за два періоди і побачите, чи окупає перша покупка залучення клієнта та що перевірити далі.'
PAGES.append(dict(
    path='/diagnostyka/', title=t, desc=dsc, crumbs=[(HOME + '#instrumenty', 'Інструменти')], eyebrow='Інструмент · 5 хвилин', h1='Діагностика бізнесу: де губляться гроші', h1_plain='Діагностика бізнесу',
    lead='Введіть заявки, покупки й&nbsp;витрати. Побачите, чи окупає перша покупка залучення клієнта і&nbsp;що перевірити далі. Без реєстрації: цифри лишаються у&nbsp;вашому браузері.',
    body='\n'.join([
        '<section class="blk"><div class="paper">'
        '<h2 class="vh">Калькулятор</h2>'
        '<form class="dg" data-diag novalidate>'
        '<p style="margin:0">Порівняйте два періоди однакової довжини, наприклад два місяці. Рахуйте лише нових клієнтів. Якщо період один, заповніть праву колонку.</p>'
        '<div class="dg-head"><span id="h-a">Було</span><span id="h-b">Стало</span></div>'
        + dg_rows +
        f'<div class="dg-act"><button class="btn btn-ink" type="submit">Порахувати<i>{AR}</i></button>'
        '<button class="lnk" type="button" data-example>Підставити приклад</button><button class="lnk" type="button" data-clear>Очистити</button></div>'
        '<p class="dg-msg neg" role="status" aria-live="polite" style="margin:0;font-weight:700"></p>'
        '</form>'
        '<div class="dg-out" hidden><div class="dg-res" role="status" aria-live="polite"></div>'
        f'<div class="dg-act" style="margin-top:20px"><a class="btn btn-clay" data-send href="{TG_URL}" rel="noopener" data-ev="diag_send">Розібрати з&nbsp;Нікітою в&nbsp;Telegram<i>{AR}</i></a>'
        '<button class="lnk" type="button" data-copy data-ev="diag_copy">Скопіювати текст</button></div>'
        '<p class="fine" style="margin-top:10px">У&nbsp;Telegram відкриється чернетка з&nbsp;підсумком розрахунку. Ви зможете її змінити перед надсиланням.</p></div>'
        '<noscript><p>Калькулятор працює в&nbsp;браузері з&nbsp;увімкненим JavaScript.</p></noscript>'
        '</div></section>',
        blk('Які витрати включати', ul([
            f'<b>{term("postiini-y-zminni-vytraty", "Змінні витрати")} на першу покупку:</b> собівартість товару чи послуги, доставка, комісія за платіж.',
            f'<b>Витрати на залучення:</b> реклама, робота підрядників і&nbsp;та частина витрат на продажі, що припадає на нових клієнтів. Разом це {term("cac", "CAC")}, якщо поділити на кількість покупок.',
            'Не рахуйте ту саму витрату двічі.',
            'Якщо між рекламою й&nbsp;оплатою минає кілька місяців, порівнюйте клієнтів одного періоду залучення з&nbsp;витратами саме на них.'])),
        blk('Що показує розрахунок',
            f'<p>Скільки лишається з&nbsp;першої покупки після змінних витрат і&nbsp;залучення. Якщо результат від’ємний, бізнес заробляє лише на повторних покупках, і&nbsp;головним стає {term("strok-okupnosti", "строк окупності")}.</p>'
            f'<p>Порівняння двох періодів показує, чи окупився приріст бюджету: скільки принесли додаткові клієнти і&nbsp;скільки вони коштували. Як це виглядає на прикладі, є&nbsp;в&nbsp;розборі <a href="/rozbory/konversiia-vpala/">«Конверсія впала з&nbsp;12% до&nbsp;9%»</a>. Повна модель із повторними покупками описана у&nbsp;статті про {term("yunit-ekonomika", "юніт-економіку")}.</p>'),
        blk('Далі', '<div class="cards">'
            + card('/audyt-biznesu/', 'Формат консалтингу', 'Аудит бізнесу', 'Якщо цифри не сходяться, розберу їх на ваших даних: із висновками і&nbsp;планом на 90 днів.')
            + card('/rozbory/', 'Приклади', 'Розбори', 'Чотири ситуації з&nbsp;цифрами: конверсія, знижка, план, окупність.') + '</div>'),
    ]),
    end_h='Цифри не сходяться?', tg_text='Добрий день, Нікіто! Порахував цифри в діагностиці бізнесу. Хочу розібрати результат.', ld=page_ld('Діагностика бізнесу', dsc), script=DG_JS))

# ------------------------------------------------------------ запис
man_path = os.path.join(ROOT, 'tools/pages-manifest.json')
old = json.load(open(man_path, encoding='utf-8')) if os.path.exists(man_path) else {}
man = {}
open(os.path.join(ROOT, 'main/kit.css'), 'w', encoding='utf-8').write(kit)
for p in PAGES:
    html = shell(p)
    # Дата й версія стилів не впливають на відбиток змісту.
    h = hashlib.sha1(re.sub(r'"dateModified": "[^"]*"|kit\.css\?v=\w+', '', html).encode()).hexdigest()[:12]
    prev = old.get(p['path'], {})
    lastmod = prev.get('lastmod', TODAY) if prev.get('hash') == h else TODAY
    html = html.replace(f'"dateModified": "{TODAY}"', f'"dateModified": "{lastmod}"')
    out = os.path.join(ROOT, p['path'].strip('/'), 'index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(html)
    man[p['path']] = {'hash': h, 'lastmod': lastmod}
json.dump(man, open(man_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
subprocess.run(['node', '-e', "import('./tools/sitemap.mjs').then(m=>console.log('адрес у sitemap', m.writeSitemap('.')))"], cwd=ROOT, check=True)
print('сторінок', len(PAGES), '· kit.css', len(kit.encode()), 'байт')
