import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EN } from './en.js';
import { setLanguage, t } from './i18n.js';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('każdy polski tekst ma tłumaczenie', () => {
  const keys = new Set();
  for (const name of readdirSync(new URL('.', import.meta.url))) {
    if (!name.endsWith('.js') || name.endsWith('.test.js')) continue;
    if (['en.js', 'i18n.js'].includes(name)) continue;
    // Bez komentarzy, żeby zostały tylko teksty widoczne dla użytkownika.
    const code = read(name).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    for (const [, key] of code.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(key.replaceAll('\\n', '\n'));
    for (const [, text] of code.matchAll(/'([^'\n]*[ąćęłńóśźż„][^'\n]*)'/gi)) keys.add(text.replaceAll('\\n', '\n'));
  }
  const html = read('../index.html').replace(/<head>[\s\S]*<\/head>/, '');
  for (const [, text] of html.matchAll(/>([^<>]+)</g)) if (text.trim()) keys.add(text.trim());
  for (const [, text] of html.matchAll(/(?:title|aria-label)="([^"]+)"/g)) keys.add(text);
  // Nazwy i słownik wyszukiwarki, który dla angielskiego nie jest potrzebny.
  const search = read('editor.js').match(/const PHRASES = \{([\s\S]*?)\};/)[1];
  const missing = [...keys].filter((k) => !(k in EN) && !k.startsWith('Ctrl+') && !['mdWriter', 'PL', 'Language / Język'].includes(k) && !search.includes(`'${k}'`));
  assert.deepEqual(missing, []);
});

test('tłumaczenia zachowują miejsca na wartości', () => {
  const slots = (s) => [...s.matchAll(/\{\d\}/g)].join();
  for (const [pl, en] of Object.entries(EN)) assert.equal(slots(en), slots(pl), pl);
});

test('t wstawia wartości dosłownie', () => {
  assert.equal(t('Zapisano {0}', 'a$&.md'), 'Zapisano a$&.md');
  setLanguage('en');
  assert.equal(t('Zapisano {0}', 'a.md'), 'Saved a.md');
  setLanguage('pl');
});
