"""Головна сторінка (консалтинг): малюнки з крапок і збирання розмітки.

Тексти лежать у tools/pages/home/home.html, стилі в base.css (спільні) і home.css.
Збирає сторінку tools/pages/build.py. Нерозривні пробіли після коротких слів розставляє typo().
"""
import os, re

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'home')
INK, HOT, SUN, COB = '#14152B', '#FF5A2B', '#FFD93B', '#2B4BFF'
CSS_SHARED, CSS_HOME = ['base.css'], ['home.css']


def src(name):
    return open(os.path.join(HERE, name), encoding='utf-8').read()


def typo(html):
    """Чіпляє прийменники, частки й розряди чисел до наступного слова. Тегів не торкається."""
    def text(t):
        t = re.sub(r'(?<=\d) (?=\d{3}\b)', '\u00a0', t)
        t = re.sub(r'(?<=\d) (?=(?:грн|млн|млрд|тис|днів|дні|день|із|з)\b)', '\u00a0', t)
        t = re.sub(r'(?<![\w’\u00a0-])([А-Яа-яІіЇїЄєҐґ]{1,2}) (?=\S)', '\\1\u00a0', t)
        return re.sub(r'(?<=\u00a0)([А-Яа-яІіЇїЄєҐґ]{1,2}) (?=\S)', '\\1\u00a0', t)
    parts = re.split(r'(<(?:script|style)\b.*?</(?:script|style)>|<[^>]+>)', html, flags=re.S)
    return ''.join(p if i % 2 else text(p) for i, p in enumerate(parts)).replace('\u00a0', '&nbsp;')


# ---------------------------------------------------------------- крапки
def c(x, y, r, f):
    return f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" fill="{f}"/>'


P, R = 21, 8.4  # крок сітки й радіус крапки


def bar(y, parts, n0=0):
    """Смуга у дві крапки заввишки. parts: (стовпців, колір) або (стовпців, None) для порожніх кілець. --n задає чергу появи."""
    out, x = [], 0
    for n, col in parts:
        for k in range(n):
            for j in (0, 1):
                look = f'r="{R:g}" fill="{col}"' if col else f'r="{R - 1.2:g}" fill="none" stroke="{HOT}" stroke-width="2.4"'
                out.append(f'<circle cx="{10 + (x + k) * P:g}" cy="{y + j * P:g}" {look} style="--n:{n0 + x + k}"/>')
        x += n
    return ''.join(out)


def pair(i, t1, b1, t2, b2):
    """Дві смуги з підписами: «було» і «стало»."""
    return (f'<svg viewBox="0 0 340 168" width="340" height="168" style="--k:{i}" aria-hidden="true"><text x="1" y="14">{t1}</text>{bar(34, b1)}'
            f'<text x="1" y="100">{t2}</text>{bar(120, b2, 6)}</svg>')


# одна крапка: 50 заявок у перших двох малюнках, 10 000 грн у третьому
D1 = pair(0, 'Було: 1 000 заявок', [(10, INK)], 'Стало: 1 600 заявок', [(16, INK)])
D2 = pair(1, 'Було: порівну', [(5, HOT), (5, COB)], 'Стало: 500 теплих, 1 100 холодних', [(5, HOT), (11, COB)])
D3 = pair(2, 'Реклама: 300 000 грн', [(15, INK)], 'Маржа: 240 000 грн', [(12, SUN), (3, None)])


def body(v, page='home.html'):
    s = src(page)
    d = dict(v, D1=D1, D2=D2, D3=D3, TG_CONTACT=v.get('TG_URL'))
    s = re.sub(r'\{([A-Z][A-Z0-9_]*)\}', lambda m: d[m.group(1)], s)
    return typo(re.sub(r'<!--.*?-->\n?', '', s, flags=re.S))

