"""Сторінки форматів, розбори й інструменти. Викликає tools/pages/build.py."""
import json, re, subprocess

import home
from home import c, HOT, SUN, COB, SKY, INK  # піктограми з крапок

B = None  # модуль build: спільні шапка, футер, посилання

BTN_AR = home.DOWN


def term(slug, label):
    return f'<a href="/business/{slug}/">{label}</a>'


def strip(s):
    return re.sub('<[^>]+>', '', s).replace('&nbsp;', ' ')


# ------------------------------------------------------------ каркас сторінки
def shell(p):
    """p: path, title, desc, c (колір першого екрана), e (колір тексту), crumbs, h1, long, lead, acts, pic, body, end_h, end_p, tg, ld, js, theme, raw"""
    def make(date):
        url = B.SITE + p['path']
        crumbs = [(B.HOME, 'Нікіта Конєв')] + p.get('crumbs', [])
        name = strip(p['h1'])
        crumb_ld = {'@type': 'BreadcrumbList', '@id': url + '#crumbs', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': l, 'item': B.SITE + h} for i, (h, l) in enumerate(crumbs)] + [
            {'@type': 'ListItem', 'position': len(crumbs) + 1, 'name': name}]}
        person = {'@type': 'Person', '@id': B.SITE + '/#nikita', 'name': 'Нікіта Конєв', 'url': B.SITE + B.HOME, 'sameAs': [B.LI_URL]}
        nodes = p['ld'](url, date) + [crumb_ld, person]
        href = B.tg(p['tg'])
        style = f"--c:{p.get('c', 'var(--sun)')}" + (f";--e:{p['e']}" if p.get('e') else '')
        dark = 'dark' if p.get('e') else 'light'
        cr = ''.join(f'<a href="{h}">{l}</a>' for h, l in crumbs)
        pic = f'<svg class="ph-p" viewBox="0 0 240 240" aria-hidden="true">{p["pic"]}</svg>' if p.get('pic') else ''
        hero = p.get('raw') or f'''<section class="ph" data-tone="{dark}" style="{style}">
  <div class="wrap ph-in">
    <div>
      <nav class="crumbs" aria-label="Шлях">{cr}</nav>
      <h1{' class="long"' if p.get('long') else ''}>{p['h1']}</h1>
      <p class="lead">{p['lead']}</p>{p.get('acts', '')}
    </div>
    {pic}
  </div>
</section>'''
        scripts = '\n'.join(B.js(x) for x in p.get('js', []) + ['ui.js'])
        return f'''<!doctype html>
<html lang="uk">
<head>
{B.head(p['title'], p['desc'], url, p.get('theme', '#FFD93B'), p.get('ogt', p['title']), p['desc'], p.get('og', 'og.jpg'), 'article' if p['path'].startswith('/rozbory/') and p['path'] != '/rozbory/' else 'website')}
<script>if(window.CSS&&CSS.supports('height','1svh'))document.documentElement.className='js'</script>
<link rel="stylesheet" href="/main/kit.css?v={B.ver('main/kit.css')}">
{B.CLARITY}
{B.ld(nodes)}
{scripts}
</head>
<body>
<a class="skip" href="#zmist">Перейти до змісту</a>
{B.header(False)}
<main id="zmist">
{hero}
{p['body']}
<section class="room room-sun fin" id="kontakt" data-tone="light">
  <div class="wrap">
    <h2>{p['end_h']}</h2>
    <p class="lead">{p.get('end_p', 'Напишіть, хто ви&nbsp;і&nbsp;яке рішення зараз перед вами. Відповідаю сам. Після першої розмови скажу, чи&nbsp;можу допомогти, у&nbsp;якому форматі та&nbsp;скільки це коштуватиме.')}</p>
    <div class="acts">
      <a class="btn btn-tg" href="{href}" rel="noopener" data-ev="page_telegram">{B.TG}Написати в&nbsp;Telegram</a>
      <a class="btn btn-line" href="{B.LI_URL}" rel="noopener" data-ev="page_linkedin">{B.LI}LinkedIn</a>
    </div>
    <p class="fine">Ще не час писати? Нові розбори публікую в&nbsp;LinkedIn: <a href="{B.LI_URL}" rel="noopener" data-ev="page_follow">стежити</a>.</p>
  </div>
</section>
</main>
{B.footer()}
{B.bar(href)}
</body>
</html>
'''
    return make


# ------------------------------------------------------------ розмітка для пошуку
def page_ld(name, desc):
    return lambda url, date: [{'@type': 'WebPage', '@id': url, 'url': url, 'name': name, 'description': desc, 'inLanguage': 'uk', 'dateModified': date,
                               'isPartOf': {'@id': B.SITE + '/#site'}, 'author': {'@id': B.SITE + '/#nikita'}, 'breadcrumb': {'@id': url + '#crumbs'}}]


def app_ld(name, desc, cat='BusinessApplication'):
    return lambda url, date: page_ld(name, desc)(url, date) + [{'@type': 'WebApplication', '@id': url + '#app', 'name': name, 'description': desc, 'url': url, 'applicationCategory': cat,
                                                               'operatingSystem': 'Web', 'inLanguage': 'uk', 'isAccessibleForFree': True, 'author': {'@id': B.SITE + '/#nikita'}}]


def service_ld(name, desc):
    return lambda url, date: [{'@type': 'WebPage', '@id': url, 'url': url, 'name': name, 'description': desc, 'inLanguage': 'uk', 'dateModified': date,
                               'isPartOf': {'@id': B.SITE + '/#site'}, 'breadcrumb': {'@id': url + '#crumbs'}, 'about': {'@id': url + '#service'}},
                              {'@type': 'Service', '@id': url + '#service', 'name': name, 'description': desc, 'url': url, 'serviceType': 'Бізнес-консалтинг',
                               'provider': {'@id': B.SITE + '/#nikita'}, 'areaServed': {'@type': 'Country', 'name': 'Україна'}}]


def article_ld(name, desc, pub):
    return lambda url, date: [{'@type': 'Article', '@id': url, 'url': url, 'headline': name, 'description': desc, 'inLanguage': 'uk', 'datePublished': pub, 'dateModified': date,
                               'author': {'@id': B.SITE + '/#nikita'}, 'publisher': {'@id': B.SITE + '/#nikita'}, 'isPartOf': {'@id': B.SITE + '/#site'},
                               'image': B.SITE + '/main/og.jpg', 'mainEntityOfPage': url}]


# ------------------------------------------------------------ цеглинки
def room(inner, cls='', first=False, tone='light', id_=''):
    return f'<section class="room {cls}"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""} data-tone="{tone}">\n<div class="wrap room-in">\n{inner}\n</div>\n</section>'


def sec(h2, inner, id_=''):
    return f'<div class="sec"{f" id={chr(34)}{id_}{chr(34)}" if id_ else ""}><h2>{h2}</h2>\n{inner}</div>'


def dots(items, d=''):
    return f'<ul class="dots"{f" style={chr(34)}--d:{d}{chr(34)}" if d else ""}>' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'


def steps(items, three=False):
    n = len(items)
    return f'<ol class="steps{" steps-3" if three else ""}">' + ''.join(
        f'<li><i aria-hidden="true">{"".join("<u" + (" class=on" if j <= k else "") + "></u>" for j in range(n))}</i><b>{b}</b>{t}</li>' for k, (b, t) in enumerate(items)) + '</ol>'


VH = '<span class="vh">Показник</span>'


def table(head, rows, sums=()):
    th = ('<thead><tr>' + ''.join(f'<th scope="col">{h or VH}</th>' for h in head) + '</tr></thead>') if head else ''
    return f'<table class="tbl">{th}<tbody>' + ''.join(f'<tr{" class=sum" if i in sums else ""}><th scope="row">{r[0]}</th>' + ''.join(f'<td>{x}</td>' for x in r[1:]) + '</tr>' for i, r in enumerate(rows)) + '</tbody></table>'


def nx(items, two=False):
    """items: (href, підпис, назва, текст, колір, колір тексту)"""
    return f'<div class="next3{" next2" if two else ""}">' + ''.join(
        f'<a class="nx" href="{h}" style="--c:{cl}{";--e:" + e if e else ""}"><span>{k}</span><h3>{t}</h3><p>{p}</p></a>' for h, k, t, p, cl, e in items) + '</div>'


# ============================================================ симулятор
def simulator():
    t = 'Рік у кріслі CEO: симулятор управлінських рішень · Нікіта Конєв'
    d = 'Безкоштовний симулятор для керівників: вісім рішень про рекламу, знижки, найм і людей в онлайн-школі. Наприкінці видно, яке рішення коштувало найдорожче.'
    game = '''<section class="sc" data-sim data-tone="dark" aria-labelledby="sim-h">
  <h1 class="vh" id="sim-h">Рік у кріслі CEO: симулятор на вісім рішень</h1>
  <div class="sc-in">
    <div class="sc-side">
      <div class="sc-top"><p class="sc-mon">Січень</p><p class="sc-step">Рішення 1 з&nbsp;8</p><p class="sc-cash">2&nbsp;000&nbsp;000&nbsp;грн</p></div>
      <div class="sc-pile"><canvas role="img" aria-label="Купа крапок показує гроші на рахунку: одна крапка дорівнює 10 000 гривень"></canvas></div>
      <div class="sc-row"><svg class="sc-line" viewBox="0 0 300 74" aria-hidden="true"></svg></div>
      <p class="sc-team">Команда <span><i style="width:60%"></i></span><b>60</b></p>
    </div>
    <div class="sc-chat" role="log" aria-label="Робочий чат" tabindex="0"></div>
    <div class="sc-opts" role="group" aria-label="Ваше рішення" hidden></div>
    <noscript><p style="padding:24px">Симулятор працює з увімкненим JavaScript. Задачі без нього є на <a href="/rozbory/">сторінці розборів</a>.</p></noscript>
  </div>
  <div class="sc-res" data-tone="light" hidden><div class="wrap sc-out"></div></div>
</section>'''
    body = room(
        '<div class="two">' + sec('Що тут відбувається', '<div class="txt"><p>Ви&nbsp;керуєте онлайн-школою на 40 людей. Команда пише в&nbsp;чат, ви&nbsp;відповідаєте одним із трьох варіантів, а&nbsp;місяці йдуть далі. Купа крапок&nbsp;— це каса: одна крапка дорівнює 10&nbsp;000&nbsp;грн.</p><p>Рік закінчується в&nbsp;грудні, але рахунок іде до 31 березня. Саме навесні видно, скільки насправді коштували листопадові знижки й&nbsp;грудневі конфлікти.</p></div>')
        + sec('Як рахуємо', '<div class="txt"><p>Під капотом проста модель: заявки, місткість відділу, конверсія, маржа, повторні покупки й&nbsp;настрій команди. Усього в&nbsp;ній 6&nbsp;561 можливий рік. Після фіналу симулятор міняє кожне ваше рішення по одному й&nbsp;показує, де був кращий хід саме у&nbsp;вашій ситуації.</p><p>Подвоїти рекламу тут можна і&nbsp;з&nbsp;найкращим, і&nbsp;з&nbsp;найгіршим результатом. Усе залежить від того, що ви&nbsp;зробите далі.</p></div>') + '</div>'
        + sec('Далі', nx([
            ('/voronka/', 'Інструмент', 'Ціна одного відсотка', 'Розкладіть власну воронку по кроках і&nbsp;знайдіть найдорожчий.', 'var(--clay)', ''),
            ('/rozbory/', 'Дев’ять ситуацій', 'Розбори', 'Ті&nbsp;самі дилеми докладніше: з&nbsp;повзунками й&nbsp;розрахунком.', 'var(--sun)', ''),
            ('/stratehichna-sesiia/', 'Формат', 'Стратегічна сесія', 'Пройдіть симулятор усією командою, а&nbsp;потім домовтеся про справжній рік.', 'var(--cobalt)', '#fff')])), 'room-white')
    return dict(path='/symuliator/', title=t, desc=d, theme='#14152B', raw=game, h1='Рік у кріслі CEO', crumbs=[(B.HOME + '#instrumenty', 'Інструменти')], body=body, js=['dots.js', 'sim.js'], og='og-sim.jpg',
                ogt='Рік у кріслі CEO: вісім рішень, одна каса',
                end_h='А&nbsp;що у&nbsp;вашому році?', tg='Добрий день, Нікіто! Пройшов симулятор CEO. Хочу розібрати рішення у своєму бізнесі.', ld=app_ld('Рік у кріслі CEO', d, 'GameApplication'))


# ============================================================ воронка
def funnel():
    t = 'Ціна одного відсотка: калькулятор воронки продажів по кроках'
    d = 'Калькулятор воронки продажів: впишіть заявки, чек і конверсію кожного кроку. Побачите, скільки гривень на рік дає плюс один відсоток і з якого кроку починати.'
    app = f"""<div class="fn" data-funnel data-nobar>
  <h2 class="vh">Калькулятор воронки</h2>
  <div class="fn-top">
    <div class="fn-sets" role="group" aria-label="Приклад воронки"><button type="button" data-set="school" aria-pressed="true">Онлайн-школа</button><button type="button" data-set="b2b" aria-pressed="false">B2B-послуги</button><button type="button" data-set="shop" aria-pressed="false">Інтернет-магазин</button><button type="button" data-set="clinic" aria-pressed="false">Клініка</button></div>
    <p class="pct-say">На місяць приходить <label><span class="vh">Заявок на місяць</span><input name="n" inputmode="numeric" autocomplete="off" size="7"></label> заявок, середній чек <label><span class="vh">Середній чек, грн</span><input name="c" inputmode="numeric" autocomplete="off" size="8"></label>&nbsp;грн.</p>
  </div>
  <div class="fn-g">
    <div class="fn-l"><ol class="fn-list"></ol><button class="btn btn-line fn-add" type="button" data-add>Додати крок</button><p class="live" data-f="live"></p></div>
    <div class="fn-v">
      <h3>Скільки людей зникає перед кожним кроком</h3>
      <canvas role="img" aria-label="Тисяча крапок показує, на якому кроці люди виходять із воронки"></canvas>
      <ul class="fn-lab"></ul>
      <dl class="fn-f"><div><dt>Наскрізна конверсія</dt><dd data-f="total">—</dd></div><div><dt>Оплат на місяць</dt><dd data-f="pays">—</dd></div><div><dt>Виручка на місяць</dt><dd data-f="month">—</dd></div></dl>
      <div class="mod-r" role="status" aria-live="polite"><p class="num" data-f="gain">—</p><h3>виручки на рік, якщо план вийде</h3><p data-f="verdict"></p><p class="fine" data-f="note" hidden>Прибраний крок рахую як 100%. На практиці частина людей відпаде на наступному, тому перевірте спершу на частині заявок.</p></div>
      <div class="acts"><a class="btn btn-sun" data-res-tg data-f="tg" href="{B.TG_URL}" rel="noopener" data-ev="funnel_tg">Перевірити план із&nbsp;Нікітою</a><button class="lnk" type="button" data-copy>Скопіювати посилання з цифрами</button></div>
    </div>
  </div>
  <noscript><p>Калькулятор працює з&nbsp;увімкненим JavaScript.</p></noscript>
</div>"""
    body = room(app, 'room-white') + room(
        '<div class="two">' + sec('Чому один відсоток коштує по-різному', f'<div class="txt"><p>Кроки воронки множаться. Якщо на кроці лишається 40% людей, плюс один пункт збільшує результат усієї воронки на 2,5%. Якщо лишається 80%, той самий пункт додає 1,25%.</p><p>Тому найслабший крок майже завжди дає найбільше грошей за один пункт. Але найлегше підняти інколи зовсім інший крок, тому поруч стоїть другий повзунок: на скільки реально зросте саме він. Детальніше про {term("konversiia", "конверсію")} і&nbsp;{term("voronka-prodazhiv", "воронку продажів")} є&nbsp;в&nbsp;словнику.</p></div>')
        + sec('Коли крок краще прибрати', '<div class="txt"><p>Довга воронка губить людей на кожному переході. Перш ніж поліпшувати крок, спитайте, чи він узагалі потрібен клієнту. Іноді дзвінок-кваліфікацію замінює коротка анкета, а&nbsp;зустріч і&nbsp;пропозиція вміщуються в&nbsp;одну розмову.</p><p>Поставте позначку «прибрати крок», і&nbsp;побачите верхню межу виграшу. Далі перевіряйте на частині заявок.</p></div>') + '</div>'
        + sec('Далі', nx([
            ('/audyt-viddilu-prodazhiv/', 'Формат', 'Аудит відділу продажів', 'Те саме на ваших даних: воронка, менеджери, канали, мотивація.', 'var(--clay)', ''),
            ('/rozbory/plan-85/', 'Розбір', 'План виконано на 85%', 'Розкладаю недобір на заявки, конверсію і&nbsp;чек.', 'var(--sun)', ''),
            ('/diagnostyka/', 'Інструмент', 'Діагностика бізнесу', 'Чи окупає перша покупка залучення клієнта.', '#fff', '')])))
    return dict(path='/voronka/', title=t, desc=d, theme='#FF5A2B', c='var(--clay)', crumbs=[(B.HOME + '#instrumenty', 'Інструменти')], h1='Ціна одного відсотка', og='og.jpg',
                lead='Розкладіть воронку по кроках. Побачите, де губляться люди, скільки гривень на рік дає кожен пункт конверсії і&nbsp;з&nbsp;якого кроку починати. Цифри лишаються у&nbsp;вашому браузері.',
                pic=pic_fun(), body=body, js=['dots.js', 'funnel.js'], end_h='Де у&nbsp;вас найдорожчий крок?', tg='Добрий день, Нікіто! Розклав свою воронку по кроках. Хочу обговорити.', ld=app_ld('Ціна одного відсотка', d))


# ============================================================ діагностика
FIELDS = [('leads', 'Заявок від нових клієнтів', 'необов’язково'), ('sales', 'Перших покупок', 'скільки нових клієнтів заплатили'), ('rev', 'Виручка з&nbsp;цих покупок, грн', ''),
          ('vc', 'Змінні витрати на ці покупки, грн', 'собівартість, доставка, комісія за платіж'), ('acq', 'Витрати на залучення, грн', 'реклама, підрядники, частка витрат на продажі')]


def diag():
    t = 'Діагностика бізнесу: чи окупається залучення клієнтів · калькулятор'
    d = 'Безкоштовний калькулятор на 5 хвилин: впишіть покупки, виручку й витрати і побачите, на що йдуть кожні 100 гривень першої покупки та чи окупає вона залучення клієнта.'
    rows = ''.join(f'<div class="dg-row"><p id="l-{k}">{l}{f"<small>{h}</small>" if h else ""}</p><input class="dg-a" name="a_{k}" inputmode="numeric" autocomplete="off" aria-labelledby="l-{k} h-a"><input name="b_{k}" inputmode="numeric" autocomplete="off" aria-labelledby="l-{k} h-b"></div>' for k, l, h in FIELDS)
    app = f"""<h2 class="vh">Калькулятор</h2>
<div class="mod dg" data-diag data-nobar>
  <form class="mod-c" novalidate>
    <h3 class="dg-cap">Приклад: онлайн-школа</h3>
    <p class="dg-sub">Впишіть поверх свої цифри за один місяць.</p>
    <div class="dg-bar"><button class="lnk" type="button" data-two aria-pressed="false">Порівняти два періоди</button><button class="lnk" type="button" data-clear>Очистити</button><button class="lnk" type="button" data-example hidden>Повернути приклад</button></div>
    <div class="dg-row dg-head"><p></p><span class="dg-a" id="h-a">Було</span><span id="h-b"><span class="only-two">Стало</span></span></div>
    {rows}
    <div class="dg-row"><p id="l-rep">Маржа з&nbsp;повторних покупок одного клієнта на місяць, грн<small>необов’язково, для строку окупності</small></p><input name="rep" inputmode="numeric" autocomplete="off" aria-labelledby="l-rep"></div>
    <button class="btn btn-d" type="submit">Показати результат</button>
    <p class="dg-msg neg" role="status" aria-live="polite"></p>
    <p class="live" hidden></p>
  </form>
  <div class="mod-v">
    <canvas role="img" aria-label="Сто крапок: на що йдуть кожні 100 гривень першої покупки"></canvas>
    <p class="mod-l"><span style="--c:#A6ABCB">змінні витрати</span><span style="--c:#6E86FF">залучення</span><span style="--c:#FFD93B">лишається</span><span style="--c:#FF5A2B">докладаєте своїх</span></p>
    <div class="dg-out" hidden>
      <div class="mod-r" role="status" aria-live="polite"><p class="num dg-n"></p><h3 class="dg-h"></h3><p class="dg-p"></p></div>
      <p class="mod-t dg-t"></p>
      <div class="acts"><a class="btn btn-sun" data-res-tg href="{B.TG_URL}" rel="noopener" data-ev="diag_send">Розібрати з&nbsp;Нікітою</a><button class="lnk" type="button" data-copy data-ev="diag_copy">Скопіювати текст</button></div>
      <div><h3>Що перевірити далі</h3><ul class="dots dg-ck"></ul></div>
      <details class="dg-all"><summary>Усі показники</summary><div class="dg-tbl"></div></details>
    </div>
  </div>
  <noscript><p>Калькулятор працює з&nbsp;увімкненим JavaScript.</p></noscript>
</div>"""
    body = room(app, 'room-white') + room(
        '<div class="two">' + sec('Які витрати включати', dots([
            f'<b>{term("postiini-y-zminni-vytraty", "Змінні витрати")} на першу покупку:</b> собівартість товару чи&nbsp;послуги, доставка, комісія за платіж.',
            f'<b>Витрати на залучення:</b> реклама, робота підрядників і&nbsp;та частина витрат на продажі, що припадає на нових клієнтів. Поділіть на кількість покупок і&nbsp;отримаєте {term("cac", "CAC")}.',
            'Не рахуйте ту&nbsp;саму витрату двічі.',
            'Якщо між рекламою й&nbsp;оплатою минає кілька місяців, порівнюйте клієнтів одного періоду залучення з&nbsp;витратами саме на них.']))
        + sec('Як читати результат', f'<div class="txt"><p>Сто крапок&nbsp;— сто гривень, які приніс новий клієнт. Коли залучення й&nbsp;змінні витрати не вміщуються в&nbsp;сотню, бізнес доплачує за кожного нового клієнта й&nbsp;заробляє лише на повторних покупках. Тоді головним стає {term("strok-okupnosti", "строк окупності")}.</p><p>Два періоди показують, чи&nbsp;окупився приріст бюджету. Як це виглядає на прикладі, є&nbsp;в&nbsp;розборі <a href="/rozbory/konversiia-vpala/">«Конверсія впала з&nbsp;12% до&nbsp;9%»</a>, а&nbsp;повна модель описана в&nbsp;статті про {term("yunit-ekonomika", "юніт-економіку")}.</p></div>') + '</div>'
        + sec('Далі', nx([
            ('/audyt-biznesu/', 'Формат', 'Аудит бізнесу', 'Якщо цифри не сходяться, розберу їх на ваших даних і&nbsp;дам план на 90 днів.', 'var(--clay)', ''),
            ('/rozbory/ltv-cac/', 'Розбір', 'LTV утричі більший за CAC, а&nbsp;грошей немає', 'Клієнт прибутковий, компанія росте, а&nbsp;зарплату платити нічим.', 'var(--sun)', ''),
            ('/voronka/', 'Інструмент', 'Ціна одного відсотка', 'Який крок воронки лагодити першим.', '#fff', '')])))
    return dict(path='/diagnostyka/', title=t, desc=d, theme='#FFD93B', crumbs=[(B.HOME + '#instrumenty', 'Інструменти')], h1='Діагностика бізнесу',
                lead='Чотири числа за місяць покажуть, на що йдуть кожні 100 гривень першої покупки і&nbsp;чи окупає вона залучення клієнта. Без реєстрації: цифри лишаються у&nbsp;вашому браузері.',
                pic=pic_diag(), body=body, js=['dots.js', 'diag.js'], end_h='Цифри не сходяться?', tg='Добрий день, Нікіто! Порахував цифри в діагностиці бізнесу. Хочу розібрати результат.', ld=app_ld('Діагностика бізнесу', d))


# ============================================================ формати
COST = 'Назву її після першої розмови, коли зрозумію задачу.'


def audit():
    t = 'Аудит бізнесу: де компанія втрачає гроші · Нікіта Конєв'
    d = 'Управлінський аудит бізнесу для власників і CEO: звіряю фінансовий звіт, рекламні витрати й продажі в CRM, показую, де губиться маржа, і даю план на 90 днів.'
    coins = ''.join(c(22 + (k % 10) * 36, 22 + (k // 10) * 36, 15.5, HOT) + (c(22 + (k % 10) * 36, 22 + (k // 10) * 36, 11.5, SUN) if k < 24 else '') for k in range(30))
    body = room('<div class="two">' + sec('Коли потрібен аудит', dots([
        'Продажі не ростуть або кожен новий клієнт обходиться дорожче за попереднього.',
        'Продажі ростуть, а&nbsp;прибуток стоїть на місці.',
        'Цифр багато, але не видно, де бізнес заробляє, а&nbsp;де втрачає.',
        'Попереду велике рішення: збільшити рекламний бюджет, найняти директора чи&nbsp;відкрити новий напрям.']))
        + sec('Що підготувати', '<div class="txt"><p>Для першої розмови досить описати ситуацію. Для аудиту знадобляться:</p></div>' + dots([
            'знеособлені дані з&nbsp;CRM;', 'звіт про доходи й&nbsp;витрати;', 'бюджет маркетингу;', 'план продажів за той самий період.'], 'var(--cobalt)')) + '</div>'
        + sec('Що я&nbsp;роблю', steps([
            ('Звіряю цифри', 'Фінансовий звіт, рекламні витрати й&nbsp;продажі в&nbsp;CRM за той самий період. Шукаю місця, де вони не сходяться.'),
            ('Розмовляю з&nbsp;людьми', 'З&nbsp;вами та&nbsp;керівниками напрямів: як ухвалюють рішення і&nbsp;хто за що відповідає.'),
            ('Рахую', f'Скільки лишається з&nbsp;продажу після {term("postiini-y-zminni-vytraty", "змінних витрат")} і&nbsp;витрат на залучення. Окремо за каналами.'),
            ('Показую результат', 'Розрахунок, висновки і&nbsp;план на 90 днів: що перевірити, хто відповідає і&nbsp;яке рішення ухвалити наприкінці.')])), 'room-white') + room(
        sec('Фрагмент аудиту: чи&nbsp;окупилися ще 24 продажі', '<div class="two two-w"><div class="pan pan-ink"><svg viewBox="0 0 368 116" role="img" aria-label="30 монет рекламного бюджету, 24 з них закриті маржею з продажів, шість порожні">' + coins + '</svg><p style="margin-top:22px;color:var(--fog)">Одна монета: 10&nbsp;000&nbsp;грн. Помаранчеве&nbsp;— додатковий бюджет, жовте&nbsp;— маржа з&nbsp;нових продажів.</p></div><div class="pan">'
            + table(None, [('24 продажі по 10&nbsp;000&nbsp;грн після змінних витрат', '+240&nbsp;000&nbsp;грн'), ('Додатковий бюджет на залучення', '−300&nbsp;000&nbsp;грн'), ('Різниця', '<span class="neg">−60&nbsp;000&nbsp;грн</span>')], (2,))
            + '<p style="margin-top:18px">Кожен із цих 24 клієнтів поки що приносить 2&nbsp;500&nbsp;грн збитку. <b>Бюджет я&nbsp;не збільшував&nbsp;би,</b> доки не з’ясую, чи&nbsp;покривають цю суму повторні покупки й&nbsp;за який час.</p></div></div>'
            + '<div style="margin-top:clamp(28px,4vw,56px)">' + steps([
                ('За 30 днів', 'Аналітик звіряє перші оплати й&nbsp;повернення з&nbsp;CRM за каналами. Фінансовий директор перевіряє змінні витрати.'),
                ('За 60 днів', 'Маркетинг тестує менший бюджет на окремій аудиторії. Порівнюємо вартість залучення й&nbsp;обсяг продажів.'),
                ('За 90 днів', f'Перевіряємо повторні платежі клієнтів із тесту. CEO вирішує, чи&nbsp;повертати бюджет: за фактичною маржею і&nbsp;{term("strok-okupnosti", "строком окупності")}.')], True)
            + '</div><p class="fine" style="margin-top:24px">Навчальний приклад, дані умовні. Повний приклад на чотири сторінки є&nbsp;<a href="' + B.HOME + '#audyt">на головній</a>.</p>')
        + sec('Скільки коштує', f'<div class="txt"><p class="lead">Вартість залежить від обсягу: скільки напрямів, каналів і&nbsp;даних треба розібрати. {COST}</p></div>')
        + sec('Поруч', nx([
            ('/audyt-viddilu-prodazhiv/', 'Формат', 'Аудит відділу продажів', 'Якщо питання саме до&nbsp;продажів: воронка, менеджери, канали, мотивація.', 'var(--cobalt)', '#fff'),
            ('/diagnostyka/', 'П’ять хвилин', 'Діагностика бізнесу', 'Порахуйте самі, чи&nbsp;окупає перша покупка залучення клієнта.', 'var(--sun)', ''),
            ('/rozbory/', 'Дев’ять ситуацій', 'Розбори', 'Конверсія, знижка, план, окупність, люди.', '#fff', '')])))
    return dict(path='/audyt-biznesu/', title=t, desc=d, theme='#FF5A2B', c='var(--clay)', crumbs=[(B.HOME + '#konsalting', 'Консалтинг')], h1='Аудит бізнесу',
                lead='Продажі ростуть, а&nbsp;грошей наприкінці місяця не більшає. Клієнт дорожчає, конверсія падає. Аудит показує, де саме бізнес втрачає гроші і&nbsp;з&nbsp;чого почати.',
                acts='<div class="acts"><a class="btn btn-d btn-hot" style="--b:var(--ink);--f:#fff;--h:var(--sun);--g:var(--ink)" href="#kontakt" data-ev="audit_hero">Обговорити аудит</a></div>',
                pic=pic_audit(), body=body, end_h='Що у&nbsp;вас не сходиться?', tg='Добрий день, Нікіто! Хочу обговорити аудит бізнесу.', ld=service_ld('Аудит бізнесу', d))


def audit_sales():
    t = 'Аудит відділу продажів: чому план не виконується · Нікіта Конєв'
    d = 'Аудит відділу продажів для власників, CEO і комерційних директорів: воронка по кроках, менеджери, канали, мотивація. На виході гіпотези з метриками і план на 90 днів.'
    body = room(sec('Що я&nbsp;перевіряю', '<ol class="steps">' + ''.join(f'<li><b>{a}</b>{x}</li>' for a, x in [
        ('Воронку по кроках', f'{term("konversiia", "Конверсію")} кожного кроку від заявки до оплати і&nbsp;ціну одного відсоткового пункту в&nbsp;грошах. Так видно, який крок лагодити першим.'),
        ('Менеджерів', 'Розрив між сильними і&nbsp;слабкими. Рахую, що зміниться, якщо більшість заявок оброблятимуть на рівні сильних.'),
        ('Канали', f'Ціну заявки, конверсію, {term("cac", "вартість залучення")} й&nbsp;окупність кожного каналу. Буває, що найдешевші заявки виходять найдорожчими в&nbsp;перерахунку на оплату.'),
        ('Довжину воронки і&nbsp;швидкість', f'Скільки кроків проходить клієнт і&nbsp;{term("shvydkist-vidpovidi-na-lid", "як швидко йому відповідають")} після заявки.'),
        ('Ролі й&nbsp;мотивацію', f'Хто за який крок відповідає і&nbsp;до яких показників прив’язана {term("bonusna-skhema", "бонусна схема")}.'),
        ('Якість розмов', 'Як оцінюють дзвінки й&nbsp;зустрічі і&nbsp;чи пов’язана ця оцінка з&nbsp;конверсією.')]) + '</ol>')
        + '<div class="two">' + sec('Що ви&nbsp;отримуєте', dots([
            f'Розрахунок {term("voronka-prodazhiv", "воронки")} по кроках у&nbsp;грошах.',
            'Перелік гіпотез. У&nbsp;кожної є&nbsp;метрика, яка її підтверджує або спростовує.',
            'План на 90 днів: що перевіряємо першим і&nbsp;хто відповідає.']))
        + sec('Що підготувати', '<div class="txt"><p>Вивантаження з&nbsp;CRM за три місяці: заявки, кроки воронки, оплати, менеджери й&nbsp;канали. Ще знадобляться план продажів і&nbsp;схема бонусів.</p></div>') + '</div>', 'room-white') + room(
        sec('Звідки в&nbsp;мене цей досвід', '<div class="two two-w"><p class="num huge">1&nbsp;500</p><div class="txt"><p class="lead">Стільки людей було в&nbsp;моїй команді, коли я&nbsp;працював директором з&nbsp;продажів великої EdTech-компанії. Три роки поспіль подвоював виручку, оптимізував витрати й&nbsp;утричі скоротив плинність.</p><p>Починав із першої лінії продажів: за шість років виростив її з&nbsp;нуля до&nbsp;500 людей. Запускав контроль якості розмов і&nbsp;показав, що його оцінка пов’язана з&nbsp;конверсією. Будував дерево метрик, яке зв’язує показники продажів із бюджетами й&nbsp;бонусами.</p></div></div>')
        + sec('Скільки коштує', f'<div class="txt"><p class="lead">Вартість залежить від розміру відділу й&nbsp;кількості каналів. {COST}</p></div>')
        + sec('Поруч', nx([
            ('/voronka/', 'Інструмент', 'Ціна одного відсотка', 'Розкладіть воронку по кроках ще до&nbsp;розмови зі мною.', 'var(--clay)', ''),
            ('/rozbory/tretii-kerivnyk/', 'Розбір', 'Третій керівник продажів за два роки', 'Що перевірити до того, як шукати четвертого.', 'var(--sun)', ''),
            ('/business/komanda/', 'Для команди', 'Командний квіз', 'Десять запитань, які показують, де керівники розуміють цифри по-різному.', '#fff', '')])))
    return dict(path='/audyt-viddilu-prodazhiv/', title=t, desc=d, theme='#2B4BFF', c='var(--cobalt)', e='#fff', crumbs=[(B.HOME + '#konsalting', 'Консалтинг')], h1='Аудит відділу продажів', long=True,
                lead='План не виконується, а&nbsp;причину кожен називає свою: погані заявки, слабкі менеджери, дорогий продукт. Аудит показує, на якому кроці воронки губляться гроші.',
                acts='<div class="acts"><a class="btn btn-d btn-hot" href="#kontakt" data-ev="audit_sales_hero">Обговорити аудит</a></div>',
                pic=pic_sales(), body=body, end_h='Де у&nbsp;вас губляться продажі?', tg='Добрий день, Нікіто! Хочу обговорити аудит відділу продажів.', ld=service_ld('Аудит відділу продажів', d))


def session():
    t = 'Стратегічна сесія для команди керівників · Нікіта Конєв'
    d = 'Стратегічна сесія і ретроспектива для команди керівників: домовитися про ціль, пріоритети й відповідальних так, щоб план виконали.'
    body = room('<div class="two">' + sec('Коли потрібна сесія', dots([
        'Команда має домовитися про план на рік або квартал.',
        'Керівники напрямів по-різному розуміють, що зараз головне.',
        'Після складного періоду треба розібрати, що спрацювало, а&nbsp;що ні. Це ретроспектива.']))
        + sec('Мій досвід', f'<div class="txt"><p>У&nbsp;великій EdTech-компанії вів річні, квартальні й&nbsp;тижневі цикли планування, проводив стратегічні сесії, воркшопи й&nbsp;ретроспективи для всієї компанії.</p><p>Що таке стратегічна сесія і&nbsp;чим вона відрізняється від наради, пояснює {term("stratehichna-sesiia", "стаття в&nbsp;словнику")}.</p></div>') + '</div>'
        + sec('Як це відбувається', steps([
            ('До&nbsp;сесії', 'Розмовляю з&nbsp;власником або CEO і&nbsp;звіряю цифри заздалегідь, щоб на сесії сперечалися про рішення.'),
            ('На сесії', 'Веду розмову так, щоб команда дійшла до&nbsp;рішень: яка ціль, що робимо першим, від чого відмовляємося, хто відповідає.'),
            ('Після', 'Фіксую домовленості письмово: рішення, відповідальні, строки.')], True)), 'room-white') + room(
        sec('Розминка для команди', '<div class="txt"><p class="lead">За тиждень до&nbsp;сесії дайте керівникам два завдання. Відповіді покажуть, про що саме варто сперечатися.</p></div><div style="margin-top:28px">' + nx([
            ('/business/komanda/', 'Десять запитань', 'Командний квіз', 'Кожен відповідає сам, а&nbsp;звіт показує, де ви&nbsp;розумієте цифри по-різному.', 'var(--clay)', ''),
            ('/symuliator/', 'Вісім рішень', 'Рік у&nbsp;кріслі CEO', 'Хай кожен проживе свій рік. Порівняйте, хто на чому заробив, а&nbsp;хто дійшов до&nbsp;касового розриву.', 'var(--ink)', '#fff')], True) + '</div>')
        + sec('Скільки коштує', f'<div class="txt"><p class="lead">Вартість залежить від розміру команди й&nbsp;обсягу підготовки. {COST}</p></div>'))
    return dict(path='/stratehichna-sesiia/', title=t, desc=d, theme='#FFD93B', crumbs=[(B.HOME + '#konsalting', 'Консалтинг')], h1='Стратегічна сесія для команди', long=True,
                lead='Потрібна стратегія на рік, яку команда справді виконає. На сесії керівники домовляються про ціль, пріоритети й&nbsp;відповідальних.',
                acts='<div class="acts"><a class="btn btn-d btn-hot" style="--b:var(--ink);--f:#fff;--h:var(--clay);--g:var(--ink)" href="#kontakt" data-ev="session_hero">Обговорити сесію</a></div>',
                pic=pic_table(), body=body, end_h='Про що має домовитися ваша команда?', tg='Добрий день, Нікіто! Хочу обговорити стратегічну сесію для команди.', ld=service_ld('Стратегічна сесія для команди', d))


# ============================================================ розбори
def model(slug):
    return f"""<div class="mod mod-m" data-model="{slug}" data-nobar>
  <div class="mod-k">
    <div class="mod-v"><canvas role="img" aria-label="Крапки показують цифри з повзунків"></canvas><div class="mod-x" aria-hidden="true"></div><p class="mod-l"></p><p class="mod-u fine"></p><div class="mod-r" role="status" aria-live="polite"><p class="num"></p><h3></h3></div></div>
    <div class="mod-c"><h3>Покрутіть цифри</h3><button class="lnk mod-reset" type="button" hidden>Повернути як було</button></div>
  </div>
  <div class="mod-w"><p class="mod-p"></p><p class="mod-t"></p></div>
</div>"""


FINE = '<p class="fine" style="margin-top:14px">Навчальний приклад, дані умовні.</p>'
# slug: (великий знак, h1, lead, що перевіряю спершу, таблиця+висновок, модель?, далі, опис, підводка в переліку, опубліковано)
R = {}


def rozbir(slug, sign, h1, lead, first, nums, then, desc, teaser, pub='2026-12-23', custom=None, then_h='Що я&nbsp;перевірив би&nbsp;далі'):
    R[slug] = dict(slug=slug, sign=sign, h1=h1, lead=lead, first=first, nums=nums, then=then, desc=desc, teaser=teaser, pub=pub, custom=custom, then_h=then_h)


def rozbory_data():
    rozbir('konversiia-vpala', '9%', 'Конверсія впала з&nbsp;12% до&nbsp;9%. Кого звільняти?',
           'Маркетинг привів більше заявок. Відділ продажів каже, що вони гірші. Власник уже шукає нового комерційного директора.',
           '<p>Звідки прийшли нові заявки. Записи розмов і&nbsp;навантаження на відділ лишаю на другий крок: спершу треба порівняти схожі заявки між собою.</p>',
           table(['Заявки', 'Було', 'Стало'], [('Теплі, купують 20%', '500', '500'), ('Холодні, купують 4%', '500', '1&nbsp;100'), ('Продажі', '120', '144'), ('Конверсія', '12%', '9%')], (2, 3))
           + f'<p>І&nbsp;теплі, і&nbsp;холодні заявки купують так само, як раніше. Загальну {term("konversiia", "конверсію")} знизили 600 нових холодних заявок, а&nbsp;продажів стало на 24 більше. <b>Підстав когось звільняти в&nbsp;цих цифрах я&nbsp;не бачу.</b></p><p>А&nbsp;от реклама не окупилася: 24 продажі принесли 240&nbsp;000&nbsp;грн після змінних витрат, додатковий бюджет становив 300&nbsp;000. Кожен новий клієнт поки що коштує 2&nbsp;500&nbsp;грн збитку.</p>',
           [f'Чи покривають повторні покупки ці 2&nbsp;500&nbsp;грн і&nbsp;за який час. Це {term("strok-okupnosti", "строк окупності")}.', 'Що буде з&nbsp;холодними заявками за місяць: частина купує пізніше.', 'Чи не прив’язаний бонус керівника продажів до&nbsp;середньої конверсії. Тоді він відповідає за рішення маркетингу.'],
           'Конверсія впала з 12% до 9%, а продажів побільшало. Розбір на цифрах: як склад заявок змінює середню конверсію і чи окупився приріст бюджету.',
           'Середня конверсія каже про склад заявок більше, ніж про роботу менеджерів.', '2026-12-18')
    rozbir('tretii-kerivnyk', '3', 'Третій керівник продажів за два роки. Кого шукати тепер?',
           'Перший «не тягнув», другий «не вписався», третій протримався пів року. Власник учетверте пише вакансію.',
           '<p>Що було однаковим за всіх трьох. Люди різні, а&nbsp;результат той самий, тому дивлюся на умови: хто ставить план, хто вирішує про знижки, кому насправді підпорядковані менеджери.</p>',
           '', [
               'Запишіть рішення, які керівник ухвалює сам: найм і&nbsp;звільнення менеджерів, розподіл заявок, знижки до&nbsp;певної межі.',
               'Рахуйте план разом: скільки заявок дасть маркетинг, яка конверсія реальна, скільки людей для цього потрібно.',
               f'Прив’яжіть {term("bonusna-skhema", "бонус")} до&nbsp;того, на що він впливає: конверсії, маржі, виконання плану за фактичної кількості заявок.',
               'Пишіть менеджерам лише через нього. Перші тижні це буде найважче.'],
           'Три керівники продажів за два роки звільнилися або не впоралися. Розбір: що перевірити в системі, перш ніж шукати четвертого.',
           'Якщо троє різних людей не впоралися в&nbsp;одному кріслі, варто оглянути крісло.', custom='check', then_h='Що змінити до&nbsp;нового найму')
    rozbir('naikrashchyi-menedzher', '×2', 'Найкращий менеджер просить посаду керівника. Даєте?',
           'Він продає вдвічі більше за інших. Каже, що готовий керувати, і&nbsp;натякає на інші пропозиції.',
           '<p>Скільки коштує саме призначення. Продавець, який став керівником, перестає продавати сам. Потім дивлюся, чи&nbsp;він уже когось навчив: продавати і&nbsp;вчити продавати&nbsp;— різна робота.</p>',
           table(['Відділ із восьми людей', 'Продажів на місяць'], [('Зараз: семеро по 10 і&nbsp;він 20', '90'), ('Після призначення, поки шукаєте заміну', '70'), ('Із новим середнім менеджером', '80'), ('Команда має додати, щоб обмін окупився', '+12,5%')], (3,))
           + '<p><b>Я&nbsp;дав&nbsp;би йому двох новачків і&nbsp;два місяці.</b> Платив&nbsp;би за їхній результат так само, як за його власний. Якщо новачки виходять на середній рівень швидше, ніж зазвичай, він уміє вчити, і&nbsp;призначення перестає бути лотереєю. Якщо ні, він лишається найсильнішим продавцем із найвищим відсотком у&nbsp;відділі.</p>',
           ['Чого він хоче: керувати людьми, більше заробляти чи&nbsp;мати статус. Друге й&nbsp;третє можна дати без посади керівника.', 'Хто візьме його клієнтів і&nbsp;заявки в&nbsp;перший місяць.', 'Що ви&nbsp;скажете йому й&nbsp;команді, якщо за пів року доведеться повернути все назад.'],
           'Найкращий продавець просить посаду керівника. Розбір на цифрах: скільки продажів зникне після призначення і на скільки має вирости команда, щоб обмін окупився.',
           'Того дня, коли він стане керівником, відділ втратить подвійні продажі.')
    rozbir('deshevi-zaiavky', '−40%', 'Заявка подешевшала на 40%. Виписати маркетингу премію?',
           'Маркетинг знайшов новий канал: заявка коштує 300&nbsp;грн замість 500. У&nbsp;звіті все зелене, а&nbsp;продажів менше.',
           '<p>Ціну оплати. Заявка&nbsp;— проміжна точка: за неї компанії ніхто не платить.</p>',
           table(['На бюджет 300&nbsp;000&nbsp;грн', 'Було', 'Стало'], [('Одна заявка, грн', '500', '300'), ('Заявок', '600', '1&nbsp;000'), ('Купують', '8%', '3,5%'), ('Оплат', '48', '35'), ('Одна оплата, грн', '6&nbsp;250', '8&nbsp;571')], (3, 4))
           + '<p>Заявка подешевшала на 40%, <b>а&nbsp;оплата подорожчала на 37%.</b> На ті&nbsp;самі гроші компанія отримала на 13 клієнтів менше, а&nbsp;відділ продажів обдзвонив на 400 людей більше.</p>',
           ['За що нараховують премію. Якщо за ціну заявки, маркетинг і&nbsp;далі шукатиме дешеві заявки.', 'Скільки часу менеджерів з’їли ці 400 розмов і&nbsp;чи не постраждали заявки з&nbsp;інших каналів.', 'Чи не купують люди з&nbsp;нового каналу пізніше: порівняйте оплати за 30 і&nbsp;60 днів.'],
           'Заявка подешевшала на 40%, а одна оплата подорожчала на 37%. Розбір на цифрах: чому маркетинг варто оцінювати за ціною оплати.',
           'У&nbsp;звіті маркетингу все зелене, а&nbsp;клієнтів стало на 13 менше.')
    rozbir('znyzhka-20', '−35%', 'Знижка 20% підняла продажі на 30%. Ми&nbsp;заробили більше?',
           'Акція закінчилася, виручка зросла, відділ продажів святкує. Власник просить повторити наступного місяця.',
           f'<p>Скільки лишається з&nbsp;одного продажу після змінних витрат: до&nbsp;знижки і&nbsp;з&nbsp;нею. Знижка зменшує ціну, а&nbsp;витрати на товар лишаються ті&nbsp;самі, тому {term("znyzhka-i-marzha", "маржа падає швидше за ціну")}.</p>',
           table(['', 'Без знижки', 'Зі знижкою'], [('Ціна, грн', '10&nbsp;000', '8&nbsp;000'), ('Змінні витрати, грн', '6&nbsp;000', '6&nbsp;000'), ('Лишається з&nbsp;продажу, грн', '4&nbsp;000', '2&nbsp;000'), ('Продажі', '100', '130'), ('Виручка, грн', '1&nbsp;000&nbsp;000', '1&nbsp;040&nbsp;000'), ('Маржа, грн', '400&nbsp;000', '260&nbsp;000')], (4, 5))
           + '<p>Виручка виросла на 4%, маржа впала на 35%. <b>Щоб заробити ті&nbsp;самі 400&nbsp;000&nbsp;грн, треба продати 200 одиниць,</b> удвічі більше, ніж до&nbsp;акції. Продали 130.</p>',
           ['Чи повертаються клієнти, які прийшли за знижкою, і&nbsp;чи купують потім за повну ціну.', 'Скільки з&nbsp;них купили&nbsp;б і&nbsp;без знижки: порівняйте з&nbsp;таким самим місяцем без акції.', f'За якого зростання продажів акція виходить у&nbsp;нуль. Це її {term("tochka-bezzbytkovosti", "точка беззбитковості")}, і&nbsp;знати її варто до&nbsp;запуску.'],
           'Знижка 20% дала +30% продажів і +4% виручки, а маржа впала на 35%. Розбір на цифрах: скільки треба продати, щоб знижка окупилася.',
           'Виручка виросла, відділ святкує, а&nbsp;заробили на третину менше.', '2026-12-18')
    rozbir('pidniaty-tsinu', '20%', 'Піднімаємо ціну на 10%. Скільки клієнтів можна втратити?',
           'Витрати виросли, маржа тане. Команда боїться, що після підвищення клієнти підуть.',
           '<p>Межу: яка частка клієнтів може піти, щоб прибуток лишився тим самим. Тоді страх перетворюється на число, яке можна перевірити.</p>',
           table(['Якщо піде 12% клієнтів', 'Було', 'Стало'], [('Ціна, грн', '10&nbsp;000', '11&nbsp;000'), ('Змінні витрати, грн', '6&nbsp;000', '6&nbsp;000'), ('Лишається з&nbsp;продажу, грн', '4&nbsp;000', '5&nbsp;000'), ('Клієнтів', '100', '88'), ('Маржа, грн', '400&nbsp;000', '440&nbsp;000')], (4,))
           + '<p>За маржі 40% підвищення на 10% витримує втрату <b>кожного п’ятого клієнта.</b> Якщо піде 12%, маржа зросте на 10%, а&nbsp;команда обслуговуватиме менше людей.</p>',
           ['Кому піднімати: новим клієнтам одразу, постійним із попередженням і&nbsp;датою.', 'Чи не почне відділ продажів мовчки роздавати знижки, щоб утримати старих клієнтів.', 'Перевірити на частині заявок: два тижні половині нових клієнтів називати нову ціну.'],
           'Скільки клієнтів можна втратити після підвищення ціни на 10%. Розбір на цифрах: межа для вашої маржі, після якої підвищення починає шкодити.',
           'Страх, що клієнти підуть, можна перетворити на одне число.')
    rozbir('plan-85', '85%', 'План продажів виконано на 85%. Слабка команда чи&nbsp;нереальний план?',
           'Квартал закрито з&nbsp;недобором півтора мільйона. Власник хоче міняти керівника відділу продажів.',
           f'<p>Із чого складався план. Виручка тут дорівнює заявкам, помноженим на конверсію і&nbsp;{term("serednii-chek", "середній чек")}. Порівнюю {term("biudzhet-i-plan-fakt", "план і&nbsp;факт")} за кожним множником окремо.</p>',
           table(['', 'План', 'Факт'], [('Заявки', '2&nbsp;000', '1&nbsp;600'), ('Конверсія в&nbsp;оплату', '10%', '10,5%'), ('Середній чек, грн', '50&nbsp;000', '50&nbsp;600'), ('Продажі', '200', '168'), ('Виручка, млн&nbsp;грн', '10,0', '8,5')], (3, 4))
           + '<p>Відділ продажів спрацював краще за план: і&nbsp;конверсія, і&nbsp;чек вищі. Заявок прийшло на 400 менше. <b>Якби їх було 2&nbsp;000, за фактичної конверсії й&nbsp;чека виручка становила&nbsp;б 10,6&nbsp;млн&nbsp;грн.</b></p>',
           ['Звідки в&nbsp;плані взялося число 2&nbsp;000 і&nbsp;чи був під нього бюджет.', 'Які канали недодали заявок і&nbsp;чому.', f'До чого прив’язані бонуси керівника продажів. Якщо до&nbsp;виручки, він відповідає за те, на що не впливає. Про це {term("plan-prodazhiv-i-kvota", "стаття про план продажів")}.'],
           'План продажів виконано на 85%. Розбір на цифрах: розкладаю недобір на заявки, конверсію і середній чек, щоб побачити, хто насправді відповідає.',
           'Відділ продажів спрацював краще за план і&nbsp;все одно не виконав його.', '2026-12-18')
    rozbir('ltv-cac', '×3', 'LTV утричі більший за CAC, а&nbsp;грошей на рахунку немає',
           'Юніт-економіка сходиться, компанія подвоює залучення. Через п’ять місяців нічим платити зарплату.',
           f'<p>Коли клієнт повертає гроші, витрачені на його залучення. Співвідношення {term("ltv", "LTV")} і&nbsp;{term("cac", "CAC")} каже, скільки бізнес заробить на клієнті за весь час. Коли саме прийдуть ці гроші, показує {term("strok-okupnosti", "строк окупності")}.</p>',
           table(None, [('Залучення одного клієнта, платимо одразу', '9&nbsp;000&nbsp;грн'), ('Маржа з&nbsp;клієнта на місяць', '1&nbsp;500&nbsp;грн'), ('Клієнт лишається в&nbsp;середньому', '18 місяців'), ('LTV', '27&nbsp;000&nbsp;грн'), ('Строк окупності', '6 місяців')], (3, 4))
           + '<p>Компанія залучала 100 клієнтів на місяць і&nbsp;вирішила залучати 200. Щомісяця вона платить на 900&nbsp;000&nbsp;грн більше, а&nbsp;кожна нова сотня клієнтів повертає по 150&nbsp;000 на місяць. <b>До&nbsp;п’ятого місяця накопичується мінус 2,25&nbsp;млн&nbsp;грн.</b> Якщо цих грошей немає, буде касовий розрив, хоча кожен клієнт прибутковий.</p>',
           ['Строк окупності за каналами: десь він три місяці, десь дев’ять.', 'Чи можна брати передоплату за кілька місяців або річний тариф.', f'Скільки грошей потрібно на запланований темп зростання. Це рахують до&nbsp;запуску реклами. Про {term("kasovyi-rozryv", "касовий розрив")} є&nbsp;стаття в&nbsp;словнику.'],
           'LTV/CAC дорівнює 3, а компанії нічим платити зарплату. Розбір на цифрах: як строк окупності перетворює зростання на касовий розрив.',
           'Кожен клієнт прибутковий, а&nbsp;подвоєне зростання з’їдає 2,25&nbsp;млн&nbsp;грн.', '2026-12-18')
    rozbir('shche-piat-menedzheriv', '+5', 'Менеджери не встигають. Наймати ще п’ятьох?',
           'Заявки висять по пів дня, керівник продажів просить п’ять ставок. Власник рахує зарплати й&nbsp;сумнівається.',
           '<p>Скільки заявок губиться через чергу і&nbsp;скільки людей закриють цю&nbsp;діру. Решта ставок працюватиме вхолосту.</p>',
           table(['Нових менеджерів', '0', '2', '5'], [('Оброблені заявки', '1&nbsp;000', '1&nbsp;200', '1&nbsp;200'), ('Продажі', '104', '120', '120'), ('Маржа, тис.&nbsp;грн', '624', '720', '720'), ('Зарплати, тис.&nbsp;грн', '450', '540', '675'), ('Лишається, тис.&nbsp;грн', '174', '180', '45')], (4,))
           + '<p>Заявок приходить 1&nbsp;200, менеджер устигає сто на місяць. Оброблена купує в&nbsp;10% випадків, та, що не дочекалася, у&nbsp;2%. Двоє нових закривають чергу й&nbsp;трохи додають до&nbsp;маржі. <b>Ще троє вже нічого не приносять:</b> заявок для них немає. П’ять ставок коштували&nbsp;б 129&nbsp;000&nbsp;грн на місяць.</p>',
           ['Чи справді менеджер устигає лише сто заявок. Подивіться, на що йде його день: розмови, CRM, пошук інформації.', 'Чи треба дзвонити всім. Коротка анкета відсіює тих, хто не збирався купувати.', 'За скільки часу новачок виходить на рівень. Закладіть це в&nbsp;розрахунок.'],
           'Відділ продажів не встигає обробляти заявки й просить п’ять ставок. Розбір на цифрах: скільки менеджерів закриють чергу, а скільки працюватимуть вхолосту.',
           'Двоє закривають чергу. П’ятеро коштують 129&nbsp;000&nbsp;грн на місяць.')


CHECKS = ['План на рік спускав власник', 'Знижки й&nbsp;ціну погоджував власник', 'Власник писав менеджерам напряму', 'Бонус керівника залежав лише від виручки', 'Кількість і&nbsp;якість заявок з&nbsp;ним не обговорювали', 'Найм і&nbsp;звільнення він узгоджував нагорі']


def rozbir_page(r):
    slugs = [s for s, _ in B.ROZ]
    k = slugs.index(r['slug']); nxt = R[slugs[(k + 1) % len(slugs)]]
    title = next(strip(r['h1']) + x for x in (' · Розбір Нікіти Конєва', ' · Розбір', '') if len(strip(r['h1']) + x) <= 70)
    if r['custom'] == 'check':
        mid = '<div class="sec"><h2>Позначте, що було однаковим за всіх трьох</h2><div class="mod" data-check data-nobar><div class="mod-c">' + ''.join(f'<label class="ck"><input type="checkbox"><span>{x}</span></label>' for x in CHECKS) + '</div><div class="mod-v"><div class="tri" aria-hidden="true">' + ''.join(f'<p>{x}</p>' + '<i></i>' * 6 for x in ('перший', 'другий', 'третій', 'четвертий?')) + '</div><div class="mod-r" role="status" aria-live="polite"><p class="num">0 із 6</p><h3></h3><p class="mod-p"></p></div></div></div></div>'
        tail = sec('Коли справа таки в&nbsp;людині', '<div class="txt"><p>Керівник мав повноваження, реальний план і&nbsp;заявки, а&nbsp;за пів року не зросла жодна з&nbsp;цифр, які від нього залежать. Тоді шукайте нового й&nbsp;почніть співбесіду із запитання, яку саме цифру він уже колись піднімав і&nbsp;як.</p></div>')
        a = '<div class="two">' + sec('Що я&nbsp;перевіряю спершу', f'<div class="txt">{r["first"]}</div>') + sec(r['then_h'], dots(r['then'])) + '</div>'
        body = room(mid + a + tail, 'room-white')
    else:
        a = '<div class="two two-w">' + sec('Що я&nbsp;перевіряю спершу', f'<div class="txt lead">{r["first"]}</div>') + sec('Цифри', f'<div class="pan roz-n">{r["nums"]}{FINE}</div>') + '</div>'
        body = room(a + f'<div class="sec"><h2>За яких цифр рішення буде іншим</h2>{model(r["slug"])}</div>' + sec(r['then_h'], dots(r['then'])), 'room-white')
    body += room(sec('Наступна ситуація', nx([
        (f'/rozbory/{nxt["slug"]}/', 'Розбір', nxt['h1'], nxt['teaser'], 'var(--clay)', ''),
        ('/voronka/', 'Інструмент', 'Ціна одного відсотка', 'Порахуйте власну воронку по кроках.', 'var(--sun)', ''),
        ('/audyt-biznesu/', 'Формат', 'Аудит бізнесу', 'Такий самий розбір на ваших даних, із планом на 90 днів.', '#fff', '')])))
    return dict(path=f'/rozbory/{r["slug"]}/', title=title, desc=r['desc'], theme='#14152B', c='var(--ink)', e='#fff', crumbs=[('/rozbory/', 'Розбори')], h1=r['h1'], long=True, lead=r['lead'],
                pic=pic_sign(r['sign']), body=body, js=['dots.js', 'models.js'] if not r['custom'] else ['check.js'], end_h='Розберемо ваші цифри?',
                tg=f'Добрий день, Нікіто! Прочитав розбір «{strip(r["h1"])}». Хочу розібрати свої цифри.', ld=article_ld(strip(r['h1']), r['desc'], r['pub']))


def rozbory_index():
    t = 'Розбори: дев’ять управлінських ситуацій на цифрах · Нікіта Конєв'
    d = 'Розбори Нікіти Конєва: конверсія впала, третій керівник продажів, дешеві заявки, знижки, підвищення ціни, недобір плану. Кожна ситуація порахована, цифри можна змінити.'
    rows = ''.join(f'<li><a href="/rozbory/{s}/"><b class="num">{R[s]["sign"]}</b><span><strong>{R[s]["h1"]}</strong><em>{R[s]["teaser"]}</em></span></a></li>' for s, _ in B.ROZ)
    body = room(f'<ol class="rz">{rows}</ol>', 'room-white') + room(sec('Своє порахувати тут', nx([
        ('/voronka/', 'Інструмент', 'Ціна одного відсотка', 'Воронка по кроках: який лагодити першим.', 'var(--clay)', ''),
        ('/diagnostyka/', 'Інструмент', 'Діагностика бізнесу', 'Чи окупає перша покупка залучення клієнта.', 'var(--sun)', ''),
        ('/symuliator/', 'Симулятор', 'Рік у&nbsp;кріслі CEO', 'Вісім таких рішень поспіль, і&nbsp;кожне впливає на наступне.', 'var(--ink)', '#fff')])))
    return dict(path='/rozbory/', title=t, desc=d, theme='#14152B', c='var(--ink)', e='#fff', h1='Розбори', lead='Дев’ять рішень, які здаються очевидними, доки їх не порахуєш. У&nbsp;кожному показую, що перевіряю спершу, який висновок дають цифри і&nbsp;за яких умов він був&nbsp;би іншим. Дані умовні.',
                pic=pic_sign('?'), body=body, end_h='А&nbsp;яка ситуація у&nbsp;вас?', tg='Добрий день, Нікіто! Прочитав розбори. Хочу розібрати свою ситуацію.', ld=page_ld('Розбори', d))


# ============================================================ піктограми 240×240
def pic_audit():
    o = [c(15 + i * 30, 15 + j * 30, 9.5, INK) for i in range(8) for j in range(8) if not (4 <= i <= 6 and 1 <= j <= 3)]
    return ''.join(o) + c(165, 75, 40, '#fff') + c(165, 75, 28, SUN)


def pic_sales():
    o = []
    for r, n in enumerate((9, 7, 5, 3, 1)):
        for k in range(n):
            o.append(c(120 + (k - (n - 1) / 2) * 26, 22 + r * 46, 10 if r < 4 else 22, '#fff' if r < 4 else SUN))
    return ''.join(o)


def pic_fun():
    o = []
    for r, n in enumerate((9, 7, 5, 3, 1)):
        for k in range(n):
            o.append(c(120 + (k - (n - 1) / 2) * 26, 22 + r * 46, 10 if r < 4 else 22, INK if r < 4 else SUN))
    return ''.join(o)


def pic_table():
    import math
    return ''.join(c(120 + 88 * math.cos(a), 120 + 88 * math.sin(a), 23, HOT if k == 0 else INK) for k, a in ((k, -math.pi / 2 + k * 2 * math.pi / 7) for k in range(7))) + c(120, 120, 34, '#fff')


def pic_diag():
    return ''.join(c(14 + (k % 10) * 23.5, 226 - (k // 10) * 23.5, 9, INK if k < 50 else COB if k < 86 else '#fff') for k in range(100))


def pic_sign(s):
    # ширина напису в кеглях (Fixel 830 / 87.5%), щоб знак завжди вміщувався в коло
    k = {'9%': 1.36, '3': .54, '×2': 1.01, '−40%': 2.48, '−35%': 2.43, '20%': 1.88, '85%': 1.88, '×3': 1.05, '+5': 1.1, '?': .5}.get(s, .62 * len(s))
    size = min(190, 198 / (k * k + .49) ** .5)
    return f'<circle cx="120" cy="120" r="118" fill="{SUN}"/><text x="{120 - size * .02:.1f}" y="{120 + size * .35:.1f}" text-anchor="middle" font-family="Fixel,sans-serif" font-weight="830" font-size="{size:.0f}" style="font-stretch:87.5%;letter-spacing:-.04em" fill="{INK}">{s}</text>'


def build(b):
    global B
    B = b
    css = b.css_min('\n'.join([home.src('base.css'), open(b.os.path.join(b.HERE, 'page.css'), encoding='utf-8').read()]))
    b.wr('main/kit.css', css + '\n')
    for p in PAGES():
        b.put(p['path'], shell(p))
    print('сторінок', len(b.man), '· kit.css', len(css.encode()), 'байт')


def PAGES():
    rozbory_data()
    return [audit(), audit_sales(), session(), rozbory_index()] + [rozbir_page(R[s]) for s, _ in B.ROZ] + [funnel(), diag(), simulator()]
