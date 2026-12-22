// Спільна збірка sitemap.xml: її викликають build-dictionary.mjs і build-rynok-roles.mjs.
// Дані беруться з двох маніфестів, тому кожен скрипт може перезібрати карту сам, не знаючи про інший.

import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://koniev.com.ua';

export function writeSitemap(root) {
  const readJson = p => (fs.existsSync(path.join(root, p)) ? JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')) : null);
  const dict = readJson('tools/dictionary-manifest.json');
  const rynok = readJson('tools/rynok-manifest.json');
  // Дата сторінки консалтингу береться з її розмітки (dateModified), щоб не вести окремий маніфест.
  // Де саме стоять сторінка консалтингу і сторінка групи, записано в tools/site.json.
  const cfg = readJson('tools/site.json') || { consulting: '/main/', club: '/' };
  const mainPath = path.join(root, cfg.consulting === '/' ? 'index.html' : cfg.consulting.replace(/^\/|\/$/g, '') + '/index.html');
  const mainDate = fs.existsSync(mainPath) ? (fs.readFileSync(mainPath, 'utf8').match(/"dateModified": "(\d{4}-\d{2}-\d{2})"/) || [])[1] : null;
  const urls = cfg.consulting === '/' ? [['/', mainDate || null], [cfg.club, null]] : [[cfg.club, null], [cfg.consulting, mainDate || null]];
  // Сторінки форматів, розбори й діагностика: їх збирає tools/pages/build.py.
  const pages = readJson('tools/pages-manifest.json');
  // Ключ home у тому ж маніфесті належить головній консалтингу, її адреса вже стоїть вище.
  if (pages) for (const [p, e] of Object.entries(pages)) if (p.startsWith('/')) urls.push([p, e.lastmod]);
  urls.push(['/rynok/', rynok ? rynok.snapshot : null]);
  if (rynok) for (const slug of Object.keys(rynok.roles)) urls.push([`/rynok/${slug}/`, rynok.snapshot]);
  if (dict) {
    // Спершу сторінка квізу й покажчик, далі статті в порядку маніфесту.
    const pages = Object.entries(dict.pages);
    const head = ['/business/', '/business/dictionary/'];
    for (const p of head) { const e = dict.pages[p]; if (e) urls.push([p, e.lastmod]); }
    for (const [p, e] of pages) if (!head.includes(p)) urls.push([p, e.lastmod]);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([p, d]) => `<url><loc>${SITE}${p}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(root, 'sitemap.xml'), xml);
  return urls.length;
}
