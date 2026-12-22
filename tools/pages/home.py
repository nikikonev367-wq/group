"""Головна сторінка (консалтинг): тексти ситуацій, перелік розборів, піктограми з крапок.

Розмітка кімнат лежить у tools/pages/home/*.html, стилі поруч у *.css, сцени з крапками в /main/home.js.
Збирає сторінку tools/pages/build.py.
"""
import json, math, os, re

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'home')
INK, HOT, SUN, COB, SKY = '#14152B', '#FF5A2B', '#FFD93B', '#2B4BFF', '#8FA2FF'


def src(name):
    return open(os.path.join(HERE, name), encoding='utf-8').read()


# Ситуації словами клієнта: питання, що перевірю, формат, куди піти самому, чернетка повідомлення.
SITS = [
    dict(q='Кожен новий клієнт дорожчий за попереднього', c='var(--clay)',
         li=['Ціну клієнта в&nbsp;кожному каналі окремо. Середня ховає і&nbsp;вдалі канали, і&nbsp;збиткові.',
             'Чи не змінився склад заявок, як у&nbsp;прикладі вище.',
             'За скільки місяців клієнт повертає те, що ви&nbsp;на нього витратили.'],
         f=('Аудит бізнесу', '/audyt-biznesu/'), m=('Порахувати самому: діагностика за чотири числа', '/diagnostyka/'),
         tg='У нас кожен новий клієнт дорожчий за попереднього. Хочу розібратися чому.'),
    dict(q='Виручка росте, а&nbsp;грошей на рахунку немає', c='var(--sun)',
         li=['Скільки лишається з&nbsp;кожного продажу після змінних витрат і&nbsp;знижок.',
             'Коли повертаються гроші, вкладені в&nbsp;рекламу.',
             'Який темп зростання компанія здатна оплатити сама.'],
         f=('Аудит бізнесу', '/audyt-biznesu/'), m=('Розбір: LTV утричі більший за CAC, а&nbsp;грошей немає', '/rozbory/ltv-cac/'),
         tg='Виручка росте, а грошей на рахунку немає. Хочу знайти, куди вони йдуть.'),
    dict(q='План не виконується, і&nbsp;в&nbsp;кожного своя причина', c='var(--cobalt)', e='#fff',
         li=['З&nbsp;чого складено план: заявки, конверсія, чек. Дивлюся, який із множників недобрав.',
             'Розрив між найсильнішими й&nbsp;найслабшими менеджерами.',
             'За що насправді платить бонусна схема.'],
         f=('Аудит відділу продажів', '/audyt-viddilu-prodazhiv/'), m=('Розбір: план виконано на 85%', '/rozbory/plan-85/'),
         tg='План продажів не виконується, і в кожного своя причина. Хочу розібратися.'),
    dict(q='Думаю, чи міняти керівника продажів', c='var(--ink)', e='#fff',
         li=['Які цифри справді залежать від нього.',
             'Що змінилося, відколи він прийшов: заявки, ціна, продукт, команда.',
             'Що зможе зробити наступний, якщо решта лишиться такою самою.'],
         f=('Консультація', '#formaty'), m=('Розбір: третій керівник продажів за два роки', '/rozbory/tretii-kerivnyk/'),
         tg='Думаю, чи міняти керівника продажів. Хочу звірити рішення.'),
    dict(q='Хочемо вирости вдвічі й&nbsp;не знаємо, з&nbsp;чого почати', c='var(--clay)',
         li=['Який важіль дасть найбільше: заявки, конверсія, чек чи повторні покупки.',
             'Що зламається першим, якщо на нього натиснути: каса, найм чи якість.',
             'Від чого доведеться відмовитися.'],
         f=('Стратегічна сесія', '/stratehichna-sesiia/'), m=('Спершу спробувати на симуляторі', '/symuliator/'),
         tg='Хочемо вирости вдвічі й не знаємо, з чого почати. Хочу обговорити.'),
    dict(q='Стратегія є, а&nbsp;команда робить своє', c='var(--sun)',
         li=['Чи однаково керівники називають головну ціль року.',
             'До яких показників прив’язані їхні бонуси.',
             'Які рішення вони ухвалюють самі, а&nbsp;з&nbsp;чим ідуть до вас.'],
         f=('Стратегічна сесія', '/stratehichna-sesiia/'), m=('Перевірити команду: командний квіз', '/business/komanda/'),
         tg='Стратегія є, а команда робить своє. Хочу обговорити стратегічну сесію.'),
    dict(q='Хочу звіряти рішення з&nbsp;кимось, хто це вже проходив', c='var(--cobalt)', e='#fff', k='Як це відбувається',
         li=['Регулярно зустрічаємося вдвох і&nbsp;дивимося на цифри бізнесу.',
             'Розбираємо рішення, які стоять перед вами зараз, поки їх ще можна змінити.',
             'Починаємо з&nbsp;того, яке з&nbsp;них ви&nbsp;відкладаєте найдовше.'],
         f=('Едвайзер', '#formaty'), m=None,
         tg='Хочу регулярно звіряти рішення з едвайзером.'),
]


def sits(tg):
    out = []
    for n, s in enumerate(SITS, 1):
        style = f"--c:{s['c']}" + (f";--e:{s['e']}" if s.get('e') else '')
        btn = 'btn btn-d ' + ('btn-white' if s['c'] in ('var(--cobalt)', 'var(--ink)') else '')
        m = f'<p class="sit-m"><a href="{s["m"][1]}" data-ev="sit_{n}_self">{s["m"][0]}</a></p>' if s['m'] else ''
        out.append(f'''      <details class="sit" name="sit" style="{style}"{" open" if n == 1 else ""}>
        <summary data-ev="sit_{n}"><i aria-hidden="true"></i><span>{s['q']}</span></summary>
        <div class="sit-in">
          <div><p class="k">{s.get('k', 'Спершу перевірю')}</p><ol>{''.join(f'<li>{x}</li>' for x in s['li'])}</ol></div>
          <div><p class="k">Формат</p><p class="sit-f"><a href="{s['f'][1]}" data-ev="sit_{n}_format">{s['f'][0]}</a></p>{m}
          <a class="{btn.strip()}" href="{tg('Добрий день, Нікіто! ' + s['tg'])}" rel="noopener" data-ev="sit_{n}_tg">Написати про це</a></div>
        </div>
      </details>''')
    return '\n'.join(out)


# ---------------------------------------------------------------- піктограми
def c(x, y, r, f=INK):
    return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}"/>'


def p_audit():
    o = []
    for i in range(7):
        for j in range(7):
            if (i, j) == (4, 2):
                continue
            o.append(c(9 + i * 17, 9 + j * 17, 5.6, INK if (i + j * 3) % 11 else SKY))
    o.append(f'<circle cx="77" cy="43" r="17.5" fill="#fff"/>' + c(77, 43, 13.5, HOT))
    return ''.join(o)


def p_one():
    return c(60, 60, 34, HOT)


def p_table():
    return ''.join(c(60 + 44 * math.cos(a), 60 + 44 * math.sin(a), 11.5, HOT if k == 0 else INK) for k, a in ((k, -math.pi / 2 + k * 2 * math.pi / 7) for k in range(7))) + c(60, 60, 15, SUN)


def p_row():
    return ''.join(c(16 + (k % 4) * 29.4, 31 + (k // 4) * 29.4, 11, HOT if k % 4 == 0 else INK) for k in range(12))


def p_fun():
    o = []
    for r, n in enumerate((13, 9, 6, 3, 1)):
        for k in range(n):
            o.append(c(60 + (k - (n - 1) / 2) * 9, 8 + r * 17, 3.7 if r < 4 else 6.5, INK if r < 4 else HOT))
    return ''.join(o)


def p_diag():
    o = []
    for k in range(20):
        o.append(c(14 + (k % 4) * 11, 74 - (k // 4) * 13, 4.6, INK))
    for k in range(24):
        o.append(c(70 + (k % 4) * 11, 74 - (k // 4) * 13, 4.6, HOT if k >= 20 else COB))
    return ''.join(o)


def p_team():
    off = {(3, 1), (3, 2), (6, 0), (8, 3), (8, 1), (5, 2)}
    return ''.join(c(9 + i * 11.4, 14 + j * 19, 4.7, HOT if (i, j) in off else INK) for i in range(10) for j in range(4))


def ring():
    return ''.join(c(110 + 78 * math.cos(a), 110 + 78 * math.sin(a), 23, HOT if k == 1 else INK) for k, a in ((k, -math.pi / 2 + k * math.pi / 4) for k in range(8)))


TAPE_T = '<span>Можливо, ця сторінка принесе вашому бізнесу ікси</span><span class="x">×</span><span>А&nbsp;можливо, просто добру розмову</span><span class="x">×</span>'
TAPE = ('<div class="tape-g">' + TAPE_T * 3 + '</div>') * 2
DOWN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5.5 12.5 12 19l6.5-6.5"/></svg>'


def body(ctx):
    """ctx: словник підстановок {CLUB}, {TG_URL}, {LI_URL}, {TG}, {LI}, {RY_*}; roz: [(slug, назва)]; tg: функція посилання з текстом."""
    h = src('act.html') + src('rooms.html')
    sub = dict(TAPE=TAPE, DOWN=DOWN, SITS=sits(ctx['tg']), DAYS='<i></i>' * 90, RING=ring(), P_AUDIT=p_audit(), P_ONE=p_one(),
               P_TABLE=p_table(), P_ROW=p_row(), P_FUN=p_fun(), P_DIAG=p_diag(), P_TEAM=p_team(),
               ROZ='\n'.join(f'          <li><a href="/rozbory/{s}/" data-ev="tools_rozbir">{t}</a></li>' for s, t in ctx['roz'][:5]))
    sub.update({k: v for k, v in ctx.items() if isinstance(v, str)})
    h = re.sub(r'\{([A-Z_]+)\}', lambda m: sub[m.group(1)], h)
    return h


CSS_SHARED = ('base.css',)
CSS_HOME = ('act.css', 'rooms.css')
