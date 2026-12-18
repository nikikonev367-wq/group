#!/usr/bin/env node
// Повідомляє пошукові системи з підтримкою IndexNow (Bing, Yandex, Seznam, Naver, Yep) про змінені сторінки.
// Google цей протокол не підтримує: для нього працюють sitemap.xml і Search Console.
//
// Запускає GitHub Actions після кожного пушу в main (.github/workflows/indexnow.yml).
// Вручну: node tools/indexnow.mjs <попередній коміт> <новий коміт> [all]
// Надсилаються лише адреси, які є в sitemap.xml: службові сторінки туди не потрапляють.

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const HOST = 'koniev.com.ua', SITE = 'https://' + HOST;
const [before, after, all] = process.argv.slice(2);
const keyFile = fs.readdirSync('.').find(f => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('У корені немає файла-ключа IndexNow');
const key = fs.readFileSync(keyFile, 'utf8').trim();
const inSitemap = [...fs.readFileSync('sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);

const changedFiles = () => {
  for (const range of [[before, after], ['HEAD~1', 'HEAD']]) {
    if (!range[0] || /^0+$/.test(range[0])) continue;
    try { return execFileSync('git', ['diff', '--name-only', range[0], range[1] || 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { /* коміту немає в неглибокій копії */ }
  }
  return null;
};
let urls = inSitemap;
const files = all === 'true' || all === 'all' ? null : changedFiles();
if (files) {
  const touched = new Set(files.filter(f => f.endsWith('.html')).map(f => SITE + '/' + f.replace(/index\.html$/, '')));
  // Дані вакансій лежать окремим файлом: його зміна означає оновлення сторінки вакансій.
  if (files.includes('rynok/listings.json')) touched.add(SITE + '/rynok/');
  urls = inSitemap.filter(u => touched.has(u));
}
if (!urls.length) { console.log('Змінених сторінок із sitemap немає, надсилати нічого.'); process.exit(0); }

const body = JSON.stringify({ host: HOST, key, keyLocation: `${SITE}/${keyFile}`, urlList: urls });
const post = url => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body });
// 200 і 202 означають, що список прийнято. 403 одразу після появи ключа означає, що файл-ключ ще не перевірено:
// чекаємо й пробуємо знову, потім напряму в Bing. Помилка тут не повинна ламати публікацію сайту.
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = false;
for (const [endpoint, tries] of [['https://api.indexnow.org/indexnow', 3], ['https://www.bing.com/indexnow', 2]]) {
  for (let i = 1; i <= tries && !ok; i++) {
    const res = await post(endpoint);
    ok = [200, 202].includes(res.status);
    console.log(`IndexNow ${new URL(endpoint).host}: адрес ${urls.length}, спроба ${i}, відповідь ${res.status} ${res.statusText}`);
    if (!ok) { console.log((await res.text()).slice(0, 300)); if (i < tries) await sleep(Number(process.env.INDEXNOW_WAIT_MS ?? 90000)); }
  }
  if (ok) break;
}
if (!ok) console.log('Список не прийнято. Наступний пуш спробує знову; вручну: Actions → IndexNow → Run workflow.');
