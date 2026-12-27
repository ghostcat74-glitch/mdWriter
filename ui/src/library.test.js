import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from './library.js';

const names = (xs) => xs.map((x) => x.name);

test('sortowanie kategorii wg nazwy i dat', () => {
  const lib = L.emptyLibrary();
  const z = L.addCategory(lib, 'Żaby', 1);
  L.addCategory(lib, 'ćma', 2);
  L.addCategory(lib, 'Zebra', 3);
  assert.deepEqual(names(L.sortedCategories(lib)), ['ćma', 'Zebra', 'Żaby']);
  lib.sort = 'created';
  assert.deepEqual(names(L.sortedCategories(lib)), ['Zebra', 'ćma', 'Żaby']);
  lib.sort = 'modified';
  L.addFile(lib, { name: 'a.md', category: z.id }, 9);
  assert.deepEqual(names(L.sortedCategories(lib)), ['Żaby', 'Zebra', 'ćma']);
});

test('usunięcie kategorii przenosi pliki na dół, wg daty utworzenia', () => {
  const lib = L.emptyLibrary();
  const c = L.addCategory(lib, 'Dom', 1);
  L.addFile(lib, { name: 'stary', category: c.id }, 1);
  L.addFile(lib, { name: 'nowy' }, 5);
  L.addFile(lib, { name: 'środek', category: c.id }, 3);
  L.removeCategory(lib, c.id);
  assert.equal(lib.categories.length, 0);
  for (const sort of Object.keys(L.SORTS)) {
    lib.sort = sort;
    assert.deepEqual(names(L.filesIn(lib, null)), ['nowy', 'środek', 'stary']);
  }
});

test('nazwy są unikalne, a pusta nazwa nic nie zmienia', () => {
  const lib = L.emptyLibrary();
  L.addCategory(lib, 'Dom');
  const c = L.addCategory(lib, 'dom');
  assert.equal(c.name, 'dom 2');
  L.renameCategory(lib, c.id, '  ');
  assert.equal(c.name, 'dom 2');
  L.renameCategory(lib, c.id, 'Praca');
  assert.equal(c.name, 'Praca');
  assert.equal(L.addFile(lib, {}).name, 'Bez tytułu');
  assert.equal(L.addFile(lib, {}).name, 'Bez tytułu 2');
});

test('ten sam plik rozpoznawany mimo innego zapisu ścieżki', () => {
  const lib = L.emptyLibrary();
  const f = L.addFile(lib, { name: 'a.md', path: 'C:\\Notatki\\A.md' });
  assert.equal(L.fileByPath(lib, 'c:/notatki/a.md'), f);
});
