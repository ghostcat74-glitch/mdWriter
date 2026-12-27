// Model segregatora: kategorie i pliki. Bez DOM i bez dostępu do dysku.

import { t } from './i18n.js';

export const SORTS = {
  name: 'Nazwa',
  created: 'Data utworzenia',
  modified: 'Data modyfikacji',
};

const collator = new Intl.Collator('pl', { numeric: true, sensitivity: 'base' });

export const emptyLibrary = () => ({ categories: [], files: [], sort: 'name', mode: 'live', theme: 'light', active: null });

/** Nazwy rosnąco, daty od najnowszej. */
export function sortedCategories(lib) {
  const byName = (a, b) => collator.compare(a.name, b.name);
  const compare = lib.sort === 'name' ? byName : (a, b) => b[lib.sort] - a[lib.sort] || byName(a, b);
  return [...lib.categories].sort(compare);
}

/** Pliki kategorii (null = bez kategorii), zawsze od najnowszego. */
export function filesIn(lib, categoryId) {
  return lib.files
    .filter((f) => f.category === categoryId)
    .sort((a, b) => b.created - a.created || collator.compare(a.name, b.name));
}

export function uniqueName(base, taken) {
  const used = new Set(taken.map((n) => n.toLocaleLowerCase('pl')));
  let name = base;
  for (let i = 2; used.has(name.toLocaleLowerCase('pl')); i++) name = `${base} ${i}`;
  return name;
}

export const category = (lib, id) => lib.categories.find((c) => c.id === id);
export const file = (lib, id) => lib.files.find((f) => f.id === id);

export function touch(lib, categoryId, now = Date.now()) {
  const c = category(lib, categoryId);
  if (c) c.modified = now;
}

export function addCategory(lib, name = t('Nowa kategoria'), now = Date.now()) {
  const c = {
    id: crypto.randomUUID(),
    name: uniqueName(name.trim() || t('Nowa kategoria'), lib.categories.map((x) => x.name)),
    created: now,
    modified: now,
    expanded: false,
  };
  lib.categories.push(c);
  return c;
}

export function renameCategory(lib, id, name, now = Date.now()) {
  const c = category(lib, id);
  const trimmed = name.trim();
  if (!c || !trimmed || trimmed === c.name) return;
  c.name = uniqueName(trimmed, lib.categories.filter((x) => x !== c).map((x) => x.name));
  c.modified = now;
}

/** Usuwa kategorię; jej pliki trafiają na dół drzewka jako pliki bez kategorii. */
export function removeCategory(lib, id) {
  for (const f of lib.files) if (f.category === id) f.category = null;
  lib.categories = lib.categories.filter((c) => c.id !== id);
}

export function addFile(lib, { name, path = null, category: categoryId = null, created }, now = Date.now()) {
  const f = {
    id: crypto.randomUUID(),
    name: name ?? uniqueName(t('Bez tytułu'), lib.files.map((x) => x.name)),
    path,
    category: categoryId,
    created: created ?? now,
    draft: null,
    draftBase: null,
  };
  lib.files.push(f);
  touch(lib, categoryId, now);
  return f;
}

export function moveFile(lib, id, categoryId, now = Date.now()) {
  const f = file(lib, id);
  if (!f || f.category === categoryId) return;
  touch(lib, f.category, now);
  f.category = categoryId;
  touch(lib, categoryId, now);
}

export function removeFile(lib, id, now = Date.now()) {
  const f = file(lib, id);
  if (!f) return;
  touch(lib, f.category, now);
  lib.files = lib.files.filter((x) => x !== f);
}

export const baseName = (path) => path.split(/[\\/]/).pop();
export const stem = (name) => name.replace(/\.[^.]+$/, '');

/** Ścieżki w Windows nie rozróżniają wielkości liter ani rodzaju ukośnika. */
const pathKey = (p) => p.replaceAll('/', '\\').toLowerCase();
export const fileByPath = (lib, path) => lib.files.find((f) => f.path && pathKey(f.path) === pathKey(path));
