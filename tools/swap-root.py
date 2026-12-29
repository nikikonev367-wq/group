#!/usr/bin/env python3
"""Переносить консалтинг на корінь домену, а сторінку групи «Поза роллю» на /poza-rolliu/.

    python3 tools/swap-root.py [РРРР-ММ-ДД] [--now]

Що робить:
 1. /main/index.html (консалтинг) стає /index.html: оновлює адреси в розмітці й посилання на групу.
 2. /index.html (група) стає /poza-rolliu/index.html: шляхи до файлів робить абсолютними, оновлює розмітку.
 3. На /main/ лишає сторінку-перехід на корінь; вона зберігає #якір і ?параметри старих посилань.
 4. Записує нові адреси в tools/site.json і перезбирає все, що від них залежить:
    сторінки форматів і розбори, словник, сторінки вакансій, sitemap.xml.
 5. Перевіряє результат. Якщо перевірка не пройшла, повертає файли як були й завершується з помилкою.

Поки триває набір у групу (до ENROL_END включно), скрипт нічого не переносить; --now знімає це обмеження.
Запускати з чистого робочого дерева git. Повторний запуск нічого не змінює.
Файли /main/ (стилі, шрифт, логотипи, картинка для соцмереж) лишаються на місці: на них посилаються всі сторінки.
"""
import datetime, json, os, re, shutil, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = 'https://koniev.com.ua'
ARGS = [a for a in sys.argv[1:] if a != '--now']
TODAY = ARGS[0] if ARGS else datetime.date.today().isoformat()
ENROL_END = '2026-12-31'  # останній день набору в групу: до нього сторінка групи стоїть на корені
CLUB = '/poza-rolliu/'
CLUB_TITLE = '<title>Поза роллю: закрита група для керівників</title>'
HOME_TITLE = '<title>Консалтинг для власників бізнесу і CEO · Нікіта Конєв</title>'


def read(p):
    return open(os.path.join(ROOT, p), encoding='utf-8').read()


def write(p, s):
    f = os.path.join(ROOT, p)
    os.makedirs(os.path.dirname(f), exist_ok=True)
    open(f, 'w', encoding='utf-8').write(s)


def sub(pattern, repl, s, expect=None, what=''):
    s, n = re.subn(pattern, repl, s)
    if expect is not None and n != expect:
        raise SystemExit(f'Очікував {expect} замін, вийшло {n}: {what or pattern}')
    if expect is None and n == 0:
        raise SystemExit(f'Не знайдено: {what or pattern}')
    return s


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, check=True, capture_output=True, text=True).stdout


# ------------------------------------------------------------ стан до початку
cfg = json.loads(read('tools/site.json'))
if cfg == {'consulting': '/', 'club': CLUB}:
    print('Консалтинг уже на корені домену, група на /poza-rolliu/. Нічого не змінюю.')
    sys.exit(0)
if cfg != {'consulting': '/main/', 'club': '/'}:
    raise SystemExit(f'Невідомий стан у tools/site.json: {cfg}')
if TODAY <= ENROL_END and '--now' not in sys.argv:
    raise SystemExit('Набір у групу триває до 31 грудня 2026 року включно, тому сторінка групи поки лишається на корені домену. '
                     'Перенесення запуститься само 1 січня 2027 року.')
if git('status', '--porcelain').strip():
    raise SystemExit('У робочому дереві є незакомічені зміни. Закомітьте або відкладіть їх і запустіть ще раз.')
club, home = read('index.html'), read('main/index.html')
if CLUB_TITLE not in club or HOME_TITLE not in home:
    raise SystemExit('Не впізнаю сторінки: у корені має бути група, у /main/ консалтинг.')
if os.path.exists(os.path.join(ROOT, 'poza-rolliu')):
    raise SystemExit('Тека /poza-rolliu/ вже існує.')


def build():
    # ------------------------------------------------------------ 1. консалтинг → корінь
    h = home
    # Меню і футер консалтингу ведуть на /grupa/. Якщо там знову стоїть корінь, переводимо на нову адресу старої сторінки групи.
    h = re.sub(r'href="/"(?= data-ev="(?:nav_club|win_club|foot_club)")', f'href="{CLUB}"', h)
    if 'href="/"' in h:
        raise SystemExit('На сторінці консалтингу лишилося посилання на корінь, якого скрипт не знає.')
    h = sub(r'https://koniev\.com\.ua/main/(?=["#?])', SITE + '/', h, what='адреси сторінки консалтингу в розмітці')
    h = sub(r'href="/main/(?=["#?])', 'href="/', h, what='посилання сторінки консалтингу на себе')
    h = sub(r'"dateModified": "\d{4}-\d{2}-\d{2}"', f'"dateModified": "{TODAY}"', h, 1, 'дата сторінки консалтингу')
    write('index.html', h)

    # ------------------------------------------------------------ 2. група → /poza-rolliu/
    c = club
    # Шляхи до файлів були відносними й працювали тільки в корені.
    c = sub(r'((?:href|src|srcset)=")(?!/|#|https?:|mailto:|tel:|data:)([^"]+")', r'\1/\2', c, what='відносні шляхи на сторінці групи')
    c = sub(r'url\((?!/|#|https?:|data:|[\'"])([^)]+)\)', r'url(/\1)', c, what='відносні шляхи у стилях сторінки групи')
    c = sub(r'<link rel="canonical" href="https://koniev\.com\.ua/">', f'<link rel="canonical" href="{SITE}{CLUB}">', c, 1, 'canonical групи')
    c = sub(r'<meta property="og:url" content="https://koniev\.com\.ua/">', f'<meta property="og:url" content="{SITE}{CLUB}">', c, 1, 'og:url групи')
    c = sub(r'href="/main/(?=["#?])', 'href="/', c, what='посилання на консалтинг зі сторінки групи')

    def ld(m):
        g = json.loads(m.group(1))
        for n in g['@graph']:
            t = n['@type']
            if t == 'WebSite':
                n['alternateName'] = 'koniev.com.ua'
            elif t == 'WebPage':
                n['@id'], n['url'], n['about'] = SITE + CLUB + '#page', SITE + CLUB, {'@id': SITE + CLUB + '#group'}
            elif t == 'Service':
                n['@id'], n['url'] = SITE + CLUB + '#group', SITE + CLUB
            elif t == 'Person':
                n['url'] = SITE + '/'
        return '<script type="application/ld+json">' + json.dumps(g, ensure_ascii=False) + '</script>'
    c = sub(r'<script type="application/ld\+json">(.*?)</script>', ld, c, 1, 'розмітка сторінки групи')
    write('poza-rolliu/index.html', c)

    # ------------------------------------------------------------ 3. перехід зі старої адреси
    write('main/index.html', f'''<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
{HOME_TITLE}
<link rel="canonical" href="{SITE}/">
<script>location.replace('/' + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=/">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body>
<p>Сторінка переїхала: <a href="/">koniev.com.ua</a></p>
</body>
</html>
''')

    # ------------------------------------------------------------ 4. сторінки оплати й оферти ведуть назад до групи
    for p in ('pay.html', 'oferta.html'):
        write(p, sub(r'<a class="back" href="/">← Повернутися на головну</a>', f'<a class="back" href="{CLUB}">← До сторінки групи</a>', read(p), 1, p))

    # Сторінка «не знайдено» тепер належить сайту консультанта, а не групи.
    write('404.html', sub(r'<title>Сторінку не знайдено · Поза роллю</title>', '<title>Сторінку не знайдено · Нікіта Конєв</title>', read('404.html'), 1, '404.html'))

    # ------------------------------------------------------------ 5. нові адреси й перезбирання
    write('tools/site.json', json.dumps({'consulting': '/', 'club': CLUB}, ensure_ascii=False, indent=1) + '\n')
    for cmd in (['python3', 'tools/pages/build.py', TODAY], ['node', 'tools/build-dictionary.mjs', TODAY], ['node', 'tools/build-rynok-roles.mjs']):
        r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
        if r.returncode:
            raise SystemExit(f'{" ".join(cmd)}:\n{r.stdout}\n{r.stderr}')


def check():
    """Повертає список проблем; порожній список означає, що все гаразд."""
    bad = []
    h, c = read('index.html'), read('poza-rolliu/index.html')
    if HOME_TITLE not in h or f'<link rel="canonical" href="{SITE}/">' not in h: bad.append('корінь: не та сторінка або canonical')
    if CLUB_TITLE not in c or f'<link rel="canonical" href="{SITE}{CLUB}">' not in c: bad.append('група: не та сторінка або canonical')
    for name, s in (('корінь', h), ('група', c)):
        for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
            try: json.loads(m.group(1))
            except ValueError: bad.append(f'{name}: розмітка не читається')
    if re.search(r'(?:href|src|srcset)="(?!/|#|https?:|mailto:|tel:|data:)[^"]', c): bad.append('група: лишився відносний шлях')
    locs = re.findall(r'<loc>([^<]+)</loc>', read('sitemap.xml'))
    if SITE + '/' not in locs or SITE + CLUB not in locs or SITE + '/main/' in locs: bad.append('sitemap: корінь, /poza-rolliu/ або /main/')
    for u in locs:
        p = u[len(SITE):]
        if not os.path.exists(os.path.join(ROOT, p.strip('/'), 'index.html') if p.endswith('/') else os.path.join(ROOT, p.strip('/'))):
            bad.append(f'sitemap: немає файла для {p}')
    stale, broken, pages = set(), set(), 0
    for d, dirs, files in os.walk(ROOT):
        dirs[:] = [x for x in dirs if x not in ('.git', 'tools', 'node_modules')]
        for f in files:
            if not f.endswith('.html'): continue
            rel = os.path.relpath(os.path.join(d, f), ROOT)
            s = open(os.path.join(d, f), encoding='utf-8').read()
            pages += 1
            if re.search(r'(?:href="|"url": ?"|"item": ?"|"@id": ?")(?:https://koniev\.com\.ua)?/main/(?=["#?])', s): stale.add(rel)
            for m in re.finditer(r'(?:href|src)="(/[^"#?]*)', s):
                t = m.group(1)
                if t.startswith('//'): continue
                fp = os.path.join(ROOT, t.strip('/'))
                if not (os.path.isfile(fp) or os.path.isfile(os.path.join(fp, 'index.html'))): broken.add(f'{rel} → {t}')
    if stale: bad.append('старі посилання на /main/: ' + ', '.join(sorted(stale)[:8]))
    if broken: bad.append('посилання в нікуди: ' + '; '.join(sorted(broken)[:8]))
    spa, ry = read('business/index.html'), read('rynok/index.html')
    if f'const CLUB="{SITE}{CLUB}";' not in spa: bad.append('квіз: адреса групи')
    if re.search(r'data-ev="cta_club[a-z_]*" href="https://koniev\.com\.ua/"', ry): bad.append('ринок: посилання на групу веде на корінь')
    return bad, pages


try:
    build()
    problems, pages = check()
except SystemExit as e:
    problems, pages = [str(e)], 0
if problems:
    git('checkout', '--', '.')
    shutil.rmtree(os.path.join(ROOT, 'poza-rolliu'), ignore_errors=True)
    print('Перенесення скасовано, файли повернуто як були:')
    for p in problems: print(' -', p)
    sys.exit(1)
print(f'Готово: консалтинг на {SITE}/, група на {SITE}{CLUB}, зі старої адреси /main/ стоїть перехід. Перевірено сторінок: {pages}.')
