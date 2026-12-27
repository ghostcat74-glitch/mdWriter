// Polecenia belki formatowania. Działają na zwykłym tekście Markdown.
import { EditorSelection } from '@codemirror/state';
import { t } from './i18n.js';

const LIST = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] )?/;
const LINE_PREFIX = /^\s*(?:>\s?)*(?:#{1,6} )?(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] )?/;

const countBack = (s, ch) => s.length - s.replace(new RegExp(`\\${ch}+$`), '').length;
const countFront = (s, ch) => s.length - s.replace(new RegExp(`^\\${ch}+`), '').length;

/** Czy znaki po obu stronach zawierają dany znacznik (rozróżnia * od **)? */
function hasMark(n, mark) {
  if (mark === '*') return n === 1 || n === 3;
  return n >= mark.length;
}

/** Włącza lub wyłącza znacznik w tekście: **pogrubienie**, *kursywa*, ~~skreślenie~~, `kod`. */
export const toggleInline = (mark) => (view) => {
  const { state } = view;
  const ch = mark[0];
  const n = mark.length;
  const { doc } = state;
  let { from, to } = state.selection.main;
  if (from === to) {
    const word = state.wordAt(from);
    if (word) ({ from, to } = word);
  }

  // Każdy wiersz osobno, bo znaczniki nie działają przez granicę akapitu.
  const segments = [];
  for (let line = doc.lineAt(from); ; line = doc.line(line.number + 1)) {
    let a = Math.max(from, line.from + LINE_PREFIX.exec(line.text)[0].length);
    let b = Math.min(to, line.to);
    const text = doc.sliceString(a, Math.max(a, b));
    a += text.length - text.trimStart().length;
    b = a + text.trim().length;
    if (b > a) segments.push({ a, b, line });
    if (line.to >= to) break;
  }

  if (!segments.length) {
    const at = state.selection.main.from;
    const before = doc.sliceString(at - n, at) === mark && doc.sliceString(at, at + n) === mark;
    view.dispatch(before
      ? { changes: { from: at - n, to: at + n }, selection: { anchor: at - n } }
      : { changes: { from: at, insert: mark + mark }, selection: { anchor: at + n } });
    return true;
  }

  for (const s of segments) {
    const text = doc.sliceString(s.a, s.b);
    const inner = Math.min(countFront(text, ch), countBack(text, ch));
    if (text.length > 2 * inner && hasMark(inner, mark)) {
      s.a += inner;
      s.b -= inner;
    }
    const outer = Math.min(
      countBack(doc.sliceString(s.line.from, s.a), ch),
      countFront(doc.sliceString(s.b, s.line.to), ch),
    );
    s.on = hasMark(outer, mark);
  }
  const remove = segments.every((s) => s.on);
  const changes = [];
  for (const { a, b, on } of segments) {
    if (remove) changes.push({ from: a - n, to: a }, { from: b, to: b + n });
    else if (!on) changes.push({ from: a, insert: mark }, { from: b, insert: mark });
  }
  const set = state.changes(changes);
  view.dispatch({
    changes: set,
    selection: { anchor: set.mapPos(segments[0].a, 1), head: set.mapPos(segments.at(-1).b, -1) },
  });
  return true;
};

function selectedLines(state) {
  const { from, to } = state.selection.main;
  const lines = [];
  for (let n = state.doc.lineAt(from).number; n <= state.doc.lineAt(to).number; n++) lines.push(state.doc.line(n));
  const filled = lines.filter((l) => l.text.trim());
  return filled.length ? filled : lines.slice(0, 1);
}

function replacePrefixes(view, edits) {
  const changes = view.state.changes(edits);
  view.dispatch({ changes, selection: view.state.selection.map(changes, 1), scrollIntoView: true });
  return true;
}

/** Poziom 1–6 ustawia nagłówek, 0 przywraca zwykły tekst. */
export const setHeading = (level) => (view) =>
  replacePrefixes(view, selectedLines(view.state).map((l) => ({
    from: l.from,
    to: l.from + /^(?:#{1,6}(?:\s+|$))?/.exec(l.text)[0].length,
    insert: level ? `${'#'.repeat(level)} ` : '',
  })));

const LIST_KINDS = {
  bullet: { test: /^\s*[-*+] (?!\[[ xX]\] )/, make: () => '- ' },
  ordered: { test: /^\s*\d+[.)] /, make: (i) => `${i + 1}. ` },
  task: { test: /^\s*[-*+] \[[ xX]\] /, make: () => '- [ ] ' },
};

export const toggleList = (kind) => (view) => {
  const { test, make } = LIST_KINDS[kind];
  const lines = selectedLines(view.state);
  const remove = lines.every((l) => test.test(l.text));
  return replacePrefixes(view, lines.map((l, i) => {
    const [all, indent] = LIST.exec(l.text);
    return { from: l.from + indent.length, to: l.from + all.length, insert: remove ? '' : make(i) };
  }));
};

export const toggleQuote = (view) => {
  const lines = selectedLines(view.state);
  const remove = lines.every((l) => /^>/.test(l.text));
  return replacePrefixes(view, lines.map((l) => ({
    from: l.from,
    to: l.from + (remove ? /^> ?/.exec(l.text)[0].length : 0),
    insert: remove ? '' : '> ',
  })));
};

/** Wstawia blok oddzielony pustymi wierszami. `select` to zakres zaznaczenia w bloku. */
function insertBlock(view, block, select) {
  const { state } = view;
  const { from, to } = state.selection.main;
  const first = state.doc.lineAt(from);
  const last = state.doc.lineAt(to);
  const replace = from !== to || !first.text.trim();
  const start = replace ? first.from : first.to;
  const end = replace ? last.to : first.to;
  const before = state.doc.sliceString(Math.max(0, start - 2), start);
  const after = state.doc.sliceString(end, end + 2);
  const lead = start === 0 || before === '\n\n' ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail = after === '\n\n' ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const base = start + lead.length;
  view.dispatch({
    changes: { from: start, to: end, insert: lead + block + tail },
    selection: EditorSelection.single(base + select[0], base + select[1]),
    scrollIntoView: true,
  });
  return true;
}

function selectedBlock(state) {
  const { from, to } = state.selection.main;
  return from === to ? '' : state.doc.sliceString(state.doc.lineAt(from).from, state.doc.lineAt(to).to);
}

export const insertCodeBlock = (view) => {
  const code = selectedBlock(view.state);
  // Ogrodzenie musi być dłuższe niż najdłuższy ciąg ` w kodzie.
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((s) => s.length));
  const fence = '`'.repeat(longest + 1);
  const at = fence.length + 1;
  return insertBlock(view, `${fence}\n${code}\n${fence}`, [at, at + code.length]);
};

export const insertTable = (view) => {
  // Zaznaczony tekst zostaje: tabela trafia pod nim.
  const { to } = view.state.selection.main;
  view.dispatch({ selection: { anchor: to } });
  const first = t('Kolumna 1');
  return insertBlock(view, `| ${first} | ${t('Kolumna 2')} |\n| --- | --- |\n|  |  |\n|  |  |`, [2, 2 + first.length]);
};

export const insertRule = (view) => {
  view.dispatch({ selection: { anchor: view.state.selection.main.to } });
  return insertBlock(view, '---', [3, 3]) && moveBelow(view);
};

function moveBelow(view) {
  const { doc, selection } = view.state;
  view.dispatch({ selection: { anchor: Math.min(doc.length, doc.lineAt(selection.main.head).to + 2) } });
  return true;
}

const insertTarget = (prefix, fallback) => (view) => {
  const { from, to } = view.state.selection.main;
  const picked = view.state.sliceDoc(from, to);
  const isUrl = /^https?:\/\/\S+$/.test(picked);
  const text = isUrl || !picked ? t(fallback) : picked;
  const url = isUrl ? picked : 'https://';
  const textAt = from + prefix.length;
  const urlAt = textAt + text.length + 2;
  view.dispatch({
    changes: { from, to, insert: `${prefix}${text}](${url})` },
    selection: isUrl || !picked
      ? { anchor: textAt, head: textAt + text.length }
      : { anchor: urlAt, head: urlAt + url.length },
  });
  return true;
};

export const insertLink = insertTarget('[', 'tekst linku');
export const insertImage = insertTarget('![', 'opis obrazu');
