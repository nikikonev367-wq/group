/* Чек-лист «третій керівник продажів»: що було однаковим за всіх трьох. */
(function () {
  'use strict';
  var d = document, app = d.querySelector('[data-check]');
  if (!app) return;
  var b = [].slice.call(app.querySelectorAll('input')), n = app.querySelector('.num'), h = app.querySelector('h3'), p = app.querySelector('.mod-p'), dots = [].slice.call(app.querySelectorAll('.tri i')), used = false;
  function paint() {
    var k = b.filter(function (x) { return x.checked; }).length;
    dots.forEach(function (x, i) { x.classList.toggle('on', b[i % 6].checked); });
    n.textContent = k + ' із 6'; n.classList.toggle('bad', k > 2);
    h.textContent = k === 0 ? 'Нічого спільного' : k < 3 ? 'Почніть із цих умов' : 'Шукати рано';
    p.textContent = k === 0 ? 'Якщо умови щоразу були інші, справді варто шукати сильнішу людину. Починайте з цифри, яку вона вже колись піднімала.'
      : k < 3 ? 'Змініть позначене до того, як виходити на ринок. Сильний кандидат сам запитає про це на співбесіді й піде, якщо відповіді не буде.'
      : 'Четвертий керівник прийде в ту саму систему й отримає той самий результат. Спершу перебудуйте умови, а поточному керівнику дайте шанс попрацювати в нових.';
  }
  app.addEventListener('change', function () { paint(); if (!used) { used = true; try { window.clarity('event', 'check_third_head'); } catch (e) { } } });
  paint();
})();
