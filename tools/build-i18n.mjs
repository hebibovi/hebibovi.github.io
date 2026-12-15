// Builds /az/index.html and /ru/index.html from the English /index.html.
// Run after every change to index.html:  node tools/build-i18n.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const SITE = 'https://ismayilhabibov.com';

// Pull the T = {en, az, ru} dictionary out of the page script.
const tStart = src.indexOf('const T={');
const tEnd = src.indexOf('\n};', tStart) + 3;
if (tStart < 0 || tEnd < 3) throw new Error('Translation dictionary "const T={...};" not found');
const T = vm.runInNewContext(src.slice(tStart, tEnd).replace('const T=', '(') .replace(/;$/, ')'));

const META = {
  az: {
    locale: 'az_AZ',
    title: 'Ismayil Habibov – Product Owner və Biznes Analitik | Fintex',
    desc: 'Ismayil Habibov — Product Owner və Biznes Analitik. Məhsul strategiyası, biznes analizi və fintex inteqrasiyaları vasitəsilə rəqəmsal məhsullar yaradır.',
    ogDesc: 'Məhsul strategiyası, biznes analizi və fintex inteqrasiyaları vasitəsilə rəqəmsal məhsullar.',
    alt: 'Ismayil Habibov – Product Owner və Biznes Analitik',
  },
  ru: {
    locale: 'ru_RU',
    title: 'Ismayil Habibov – Product Owner и бизнес-аналитик | Финтех',
    desc: 'Ismayil Habibov — Product Owner и бизнес-аналитик. Создаёт цифровые продукты через продуктовую стратегию, бизнес-анализ и финтех-интеграции.',
    ogDesc: 'Цифровые продукты через продуктовую стратегию, бизнес-анализ и финтех-интеграции.',
    alt: 'Ismayil Habibov – Product Owner и бизнес-аналитик',
  },
};

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function must(html, re, to, label) {
  if (!re.test(html)) throw new Error('Pattern not found: ' + label);
  return html.replace(re, to);
}

for (const [lang, m] of Object.entries(META)) {
  const dict = T[lang];
  let h = src;
  h = must(h, /<html lang="en" data-page="en">/, `<html lang="${lang}" data-page="${lang}">`, 'html tag');
  h = must(h, /<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`, 'title');
  h = must(h, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(m.desc)}" />`, 'description');
  h = must(h, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(m.title)}" />`, 'og:title');
  h = must(h, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(m.ogDesc)}" />`, 'og:description');
  h = must(h, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${SITE}/${lang}/" />`, 'og:url');
  h = must(h, /<meta property="og:image:alt" content="[^"]*" \/>/, `<meta property="og:image:alt" content="${esc(m.alt)}" />`, 'og:image:alt');
  h = must(h, /<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${m.locale}" />`, 'og:locale');
  h = must(h, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${SITE}/${lang}/" />`, 'canonical');
  // Static text: every data-i element gets its translation in the HTML itself, so search engines see it.
  let missing = [];
  h = h.replace(/(data-i="(\w+)"[^>]*>)([^<]*)(<)/g, (all, open, key, text, lt) => {
    if (dict[key] == null) { missing.push(key); return all; }
    return open + esc(dict[key]) + lt;
  });
  if (missing.length) throw new Error(`${lang}: missing translations for ${[...new Set(missing)].join(', ')}`);
  h = h.replace(/<button data-l="(\w+)" aria-pressed="(true|false)">/g, (a, l) => `<button data-l="${l}" aria-pressed="${l === lang}">`);
  h = must(h, /<head>\n/, '<head>\n<!-- Generated from /index.html by tools/build-i18n.mjs. Do not edit by hand. -->\n', 'head');
  fs.mkdirSync(path.join(root, lang), { recursive: true });
  fs.writeFileSync(path.join(root, lang, 'index.html'), h);
  console.log(`wrote ${lang}/index.html`);
}
