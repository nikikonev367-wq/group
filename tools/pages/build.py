#!/usr/bin/env python3
"""Збирає головну сторінку консалтингу, сторінки форматів, розбори й інструменти.

    python3 tools/pages/build.py [РРРР-ММ-ДД]

Звідки що береться:
  tools/pages/home/*.html, *.css   розмітка і стилі головної
  tools/pages/home.py              тексти ситуацій і піктограми головної
  tools/pages/page.css             стилі решти сторінок
  tools/pages/content.py           тексти форматів, розборів та інструментів
  main/*.js                        сцени з крапками, симулятор, калькулятори

Куди пише: головна йде за адресою consulting із tools/site.json (до 26 грудня 2026 це /main/, далі /),
решта сторінок у свої теки, спільні стилі в /main/kit.css. Адреси й дати складає в tools/pages-manifest.json,
звідки їх читає tools/sitemap.mjs. Дата сторінки змінюється лише тоді, коли змінився її зміст.
"""
import datetime, hashlib, json, os, re, subprocess, sys, urllib.parse

sys.dont_write_bytecode = True  # інакше автоматичне перенесення закомітить __pycache__

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import home  # noqa: E402

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SITE = 'https://koniev.com.ua'
TODAY = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
TG_URL = 'https://t.me/konevkonev'
LI_URL = 'https://www.linkedin.com/in/nikita-koniev-7ba4ba2a9/'
CFG = json.load(open(os.path.join(ROOT, 'tools/site.json'), encoding='utf-8'))
HOME, CLUB = CFG['consulting'], CFG['club']
HOME_FILE = 'index.html' if HOME == '/' else HOME.strip('/') + '/index.html'


def rd(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()


def wr(p, s):
    f = os.path.join(ROOT, p)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'w', encoding='utf-8').write(s)


def ver(p):
    return hashlib.sha1(open(os.path.join(ROOT, p), 'rb').read()).hexdigest()[:8]


def js(p):
    return f'<script src="/main/{p}?v={ver("main/" + p)}" defer></script>'


def css_min(s):
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    return re.sub(r'\n\s*', '\n', s).strip()


def tg(text):
    return TG_URL + '?text=' + urllib.parse.quote(text)


def esc(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')


def nb(n):
    return f'{n:,}'.replace(',', '&nbsp;')


CLARITY = '<script>(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","zlxqmkfcxn");</script>'
TG = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M16.906 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>'
LI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z"/></svg>'
NAME = '<span class="i" style="--c:var(--clay)"><span>і</span></span>'
LOGO = f'Н{NAME}к{NAME.replace("--clay", "--cobalt")}та Конєв'


def header(at_home):
    b = '' if at_home else HOME
    return f'''<header class="top">
  <div class="wrap top-in">
    <a class="top-name" href="{HOME}" aria-label="Нікіта Конєв, на головну">{LOGO}</a>
    <nav class="top-nav" aria-label="Розділи сайту">
      <a href="{b}#konsalting" data-ev="nav_consulting">Консалтинг</a>
      <a href="{b}#praktyka" data-ev="nav_track">Досвід</a>
      <a href="{b}#instrumenty" data-ev="nav_tools">Інструменти</a>
      <a class="wide" href="{b}#poza-rolliu" data-ev="nav_club">Група</a>
      <a href="{b}#pro-mene" data-ev="nav_about">Про мене</a>
    </nav>
    <a class="btn top-cta" href="#kontakt" data-ev="nav_contact">Написати</a>
  </div>
</header>'''


def footer():
    return f'''<footer class="foot" data-tone="dark">
  <div class="wrap">
    <nav class="foot-nav" aria-label="Інші сторінки сайту">
      <div><p>Консалтинг</p><a href="/audyt-biznesu/">Аудит бізнесу</a><a href="/audyt-viddilu-prodazhiv/">Аудит відділу продажів</a><a href="/stratehichna-sesiia/">Стратегічна сесія</a><a href="/rozbory/">Розбори</a></div>
      <div><p>Інструменти</p><a href="/symuliator/">Рік у кріслі CEO</a><a href="/voronka/">Ціна одного відсотка</a><a href="/diagnostyka/">Діагностика бізнесу</a><a href="/business/komanda/">Командний квіз</a></div>
      <div><p>Ще від мене</p><a href="{CLUB}" data-ev="foot_club">Група «Поза роллю»</a><a href="/rynok/" data-ev="foot_rynok">Ринок керівних вакансій</a><a href="/business/" data-ev="foot_quiz">Квіз «Мова бізнесу»</a><a href="/business/dictionary/" data-ev="foot_dict">Словник бізнес-термінів</a></div>
    </nav>
    <p class="foot-l"><span>ФОП Конєв Нікіта Сергійович, 2026</span><a href="/privacy.html">Політика конфіденційності</a><span>Сайт збирає знеособлену статистику відвідувань через Microsoft Clarity.</span></p>
  </div>
</footer>'''


def bar(href):
    return f'''<aside class="bar" aria-label="Написати Нікіті">
  <a class="bar-main" href="{href}" rel="noopener" data-ev="bar_telegram">{TG}<span>Написати в Telegram</span></a>
  <a class="bar-li" href="{LI_URL}" rel="noopener" aria-label="LinkedIn Нікіти Конєва" data-ev="bar_linkedin">{LI}</a>
</aside>'''


def head(title, desc, url, theme, og_title, og_desc, og_img='og.jpg', og_type='website', extra=''):
    img = f'{SITE}/main/{og_img}'
    return f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="{theme}">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="Нікіта Конєв">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(og_title)}">
<meta property="og:description" content="{esc(og_desc)}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{img}">
<link rel="icon" href="/main/favicon.ico" sizes="48x48">
<link rel="icon" href="/main/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/main/apple-touch-icon.png">
<link rel="preload" href="/main/fixel.woff2" as="font" type="font/woff2" crossorigin>{extra}'''


def ld(nodes):
    return '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@graph': nodes}, ensure_ascii=False) + '</script>'


# ============================================================ головна
ROZ = [
    ('konversiia-vpala', 'Конверсія впала з&nbsp;12% до&nbsp;9%. Кого звільняти?'),
    ('tretii-kerivnyk', 'Третій керівник продажів за два роки. Кого шукати тепер?'),
    ('naikrashchyi-menedzher', 'Найкращий менеджер просить посаду керівника. Даєте?'),
    ('deshevi-zaiavky', 'Заявка подешевшала на 40%. Виписати маркетингу премію?'),
    ('znyzhka-20', 'Знижка 20% підняла продажі на 30%. Ми заробили більше?'),
    ('pidniaty-tsinu', 'Піднімаємо ціну на 10%. Скільки клієнтів можна втратити?'),
    ('plan-85', 'План виконано на 85%. Слабка команда чи нереальний план?'),
    ('ltv-cac', 'LTV утричі більший за CAC, а&nbsp;грошей на рахунку немає'),
    ('shche-piat-menedzheriv', 'Менеджери не встигають. Наймати ще п’ятьох?'),
]


def market():
    rows = json.loads(rd('rynok/listings.json'))
    return len(rows), sum(1 for r in rows if r[3] == 0)


def build_home(lastmod):
    n, c = market()
    url = SITE + HOME
    title = 'Консалтинг для власників бізнесу і CEO · Нікіта Конєв'
    desc = 'Аудит бізнесу, консультації, едвайзер і стратегічні сесії для власників, CEO та комерційних директорів. Нікіта Конєв: екс-CEO Neoversity, 14 років в EdTech.'
    ogt = 'Маркетинг каже одне, продажі кажуть інше. Розставляю крапки над «і»'
    ogd = 'Нікіта Конєв, консалтинг для власників і CEO: аудит бізнесу, стратегія, економіка, продажі. Розбори, симулятор CEO і калькулятор воронки.'
    body = home.body(dict(CLUB=CLUB, TG_URL=TG_URL, LI_URL=LI_URL, TG=TG, LI=LI, RY_N=str(n), RY_C=str(c),
                          RY_NT=f'<span data-ry="n">{nb(n)}</span>', RY_CT=f'<span data-ry="c">{nb(c)}</span>', tg=tg, roz=ROZ))
    css = css_min('\n'.join(home.src(x) for x in home.CSS_SHARED + home.CSS_HOME))
    faq = [(re.sub('<[^>]+>', '', q).replace('&nbsp;', ' '), re.sub('<[^>]+>', '', a).replace('&nbsp;', ' ')) for q, a in re.findall(r'<details class="qa"><summary>(.*?)</summary><p>(.*?)</p></details>', body, re.S)]
    assert len(faq) >= 3, 'Не знайдено запитань для розмітки FAQPage'
    offer = lambda name, d, u=None: {'@type': 'Offer', 'itemOffered': {'@type': 'Service', 'name': name, 'description': d, **({'url': SITE + u} if u else {})}}
    nodes = [
        {'@type': 'WebPage', '@id': url + '#page', 'url': url, 'name': title, 'description': desc, 'inLanguage': 'uk', 'dateModified': lastmod,
         'isPartOf': {'@id': SITE + '/#site'}, 'about': {'@id': url + '#consulting'}, 'mainEntity': {'@id': SITE + '/#nikita'},
         'primaryImageOfPage': {'@type': 'ImageObject', 'url': SITE + '/main/og.jpg'}},
        {'@type': 'WebSite', '@id': SITE + '/#site', 'url': SITE + '/', 'name': 'Нікіта Конєв', 'inLanguage': 'uk', 'publisher': {'@id': SITE + '/#nikita'}},
        {'@type': 'Person', '@id': SITE + '/#nikita', 'name': 'Нікіта Конєв', 'alternateName': 'Nikita Koniev', 'url': url, 'image': SITE + '/host.jpg',
         'jobTitle': 'Бізнес-консультант, екс-CEO Neoversity',
         'description': 'Екс-CEO Neoversity, 14 років в EdTech. Консультую власників, CEO і комерційних директорів: стратегія, економіка бізнесу, продажі. Веду закриту групу для керівників «Поза роллю».',
         'knowsAbout': ['Стратегія бізнесу', 'Економіка бізнесу', 'Продажі', 'Комерційне управління', 'EdTech'], 'knowsLanguage': ['uk', 'en'], 'sameAs': [LI_URL, TG_URL],
         'alumniOf': [{'@type': 'Organization', 'name': x} for x in ('Neoversity', 'Like Центр', 'Skyeng')]},
        {'@type': 'Service', '@id': url + '#consulting', 'name': 'Консалтинг для власників і CEO', 'serviceType': 'Бізнес-консалтинг', 'url': url + '#konsalting',
         'description': 'Допомагаю власникам, CEO і комерційним директорам ухвалювати рішення про стратегію, економіку бізнесу та продажі.', 'provider': {'@id': SITE + '/#nikita'},
         'areaServed': {'@type': 'Country', 'name': 'Україна'}, 'audience': {'@type': 'BusinessAudience', 'audienceType': 'Власники бізнесу, CEO, комерційні директори'},
         'hasOfferCatalog': {'@type': 'OfferCatalog', 'name': 'Формати роботи', 'itemListElement': [
             offer('Аудит бізнесу', 'Звіряю фінансовий звіт, рекламні витрати й продажі в CRM, розмовляю з вами та керівниками напрямів. Показую, що гальмує зростання, і даю план на 90 днів.', '/audyt-biznesu/'),
             offer('Аудит відділу продажів', 'Воронка по кроках, менеджери, канали, мотивація. На виході гіпотези з метриками і план на 90 днів.', '/audyt-viddilu-prodazhiv/'),
             offer('Консультація', 'Беремо одну задачу й доводимо її до рішення.'),
             offer('Стратегічна сесія', 'Керівники домовляються про ціль, пріоритети й відповідальних.', '/stratehichna-sesiia/'),
             offer('Едвайзер', 'Регулярно зустрічаюся з власником або CEO: разом дивимося на цифри й рішення.')]}},
        {'@type': 'FAQPage', '@id': url + '#faq', 'inLanguage': 'uk', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faq]},
    ]
    return f'''<!doctype html>
<html lang="uk">
<head>
{head(title, desc, url, '#FFD93B', ogt, ogd)}
<script>if(window.CSS&&CSS.supports('height','1svh'))document.documentElement.className='js'</script>
<style>
{css}
</style>
{CLARITY}
{ld(nodes)}
{js('dots.js')}
{js('home.js')}
</head>
<body>
<!-- Сторінку збирає tools/pages/build.py; правити тексти в tools/pages/home/ і tools/pages/home.py -->
<a class="skip" href="#zmist">Перейти до змісту</a>
{header(True)}
<main id="zmist">
{body}
</main>
{footer()}
{bar(TG_URL)}
</body>
</html>
'''


MAN = 'tools/pages-manifest.json'
old = json.loads(rd(MAN)) if os.path.exists(os.path.join(ROOT, MAN)) else {}
man = {}


def stamp(html):
    """Відбиток змісту: дата і версії файлів на нього не впливають."""
    return hashlib.sha1(re.sub(r'"dateModified": "[^"]*"|\?v=\w+|data-n="\d+"|data-c="\d+"|<span data-ry="\w">[^<]*</span>', '', html).encode()).hexdigest()[:12]


def put(path, make, key=None):
    key = key or path
    h = stamp(make(TODAY))
    prev = old.get(key, {})
    date = prev.get('lastmod', TODAY) if prev.get('hash') == h else TODAY
    wr(path.strip('/') + '/index.html' if path != '/' else 'index.html', make(date))
    man[key] = {'hash': h, 'lastmod': date}


put(HOME, build_home, 'home')
if os.path.exists(os.path.join(HERE, 'content.py')):
    import content  # noqa: E402
    content.build(sys.modules[__name__])
wr(MAN, json.dumps(man, ensure_ascii=False, indent=1))
subprocess.run(['node', '-e', "import('./tools/sitemap.mjs').then(m => m.writeSitemap('.'))"], cwd=ROOT, check=True)
print('головна:', len(rd(HOME_FILE).encode()), 'байт')
