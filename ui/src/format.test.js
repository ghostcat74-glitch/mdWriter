import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import * as F from './format.js';

/** W tekście [ i ] oznaczają zaznaczenie, a | kursor (tylko na wejściu). */
function run(cmd, doc, anchor, head = anchor) {
  const view = {
    state: EditorState.create({ doc, selection: { anchor, head } }),
    dispatch(spec) { this.state = this.state.update(spec).state; },
  };
  cmd(view);
  return view;
}
const text = (v) => v.state.doc.toString();
const picked = (v) => v.state.sliceDoc(v.state.selection.main.from, v.state.selection.main.to);

test('pogrubienie włącza się i wyłącza', () => {
  const v = run(F.toggleInline('**'), 'ala ma kota', 4, 6);
  assert.equal(text(v), 'ala **ma** kota');
  assert.equal(picked(v), 'ma');
  F.toggleInline('**')(v);
  assert.equal(text(v), 'ala ma kota');
});

test('kursywa i pogrubienie się nie mylą', () => {
  const v = run(F.toggleInline('*'), '**ma**', 2, 4);
  assert.equal(text(v), '***ma***');
  F.toggleInline('**')(v);
  assert.equal(text(v), '*ma*');
  F.toggleInline('*')(v);
  assert.equal(text(v), 'ma');
});

test('zaznaczenie razem ze znacznikami też je zdejmuje', () => {
  assert.equal(text(run(F.toggleInline('**'), '**ma**', 0, 6)), 'ma');
});

test('słowo pod kursorem, pusty wiersz i kilka wierszy', () => {
  assert.equal(text(run(F.toggleInline('~~'), 'ala ma', 1)), '~~ala~~ ma');
  const v = run(F.toggleInline('**'), '', 0);
  assert.equal(text(v), '****');
  assert.equal(v.state.selection.main.head, 2);
  F.toggleInline('**')(v);
  assert.equal(text(v), '');
  assert.equal(text(run(F.toggleInline('**'), '- a\n\n- b', 0, 8)), '- **a**\n\n- **b**');
});

test('nagłówki', () => {
  assert.equal(text(run(F.setHeading(2), '# Tytuł', 3)), '## Tytuł');
  assert.equal(text(run(F.setHeading(0), '### Tytuł', 5)), 'Tytuł');
  const v = run(F.setHeading(1), '', 0);
  assert.equal(v.state.selection.main.head, 2);
});

test('listy zamieniają się między sobą', () => {
  const v = run(F.toggleList('bullet'), 'a\nb', 0, 3);
  assert.equal(text(v), '- a\n- b');
  F.toggleList('ordered')(v);
  assert.equal(text(v), '1. a\n2. b');
  F.toggleList('task')(v);
  assert.equal(text(v), '- [ ] a\n- [ ] b');
  F.toggleList('task')(v);
  assert.equal(text(v), 'a\nb');
});

test('cytat', () => {
  const v = run(F.toggleQuote, 'a\nb', 0, 3);
  assert.equal(text(v), '> a\n> b');
  F.toggleQuote(v);
  assert.equal(text(v), 'a\nb');
});

test('bloki są oddzielone pustymi wierszami i nie kasują tekstu', () => {
  assert.equal(text(run(F.insertCodeBlock, 'x', 0, 1)), '```\nx\n```\n\n');
  assert.equal(text(run(F.insertRule, 'a\nb', 0)), 'a\n\n---\n\nb');
  assert.match(text(run(F.insertTable, 'ważne', 0, 5)), /^ważne\n\n\| Kolumna 1/);
});

test('link', () => {
  const v = run(F.insertLink, 'strona', 0, 6);
  assert.equal(text(v), '[strona](https://)');
  assert.equal(picked(v), 'https://');
  const u = run(F.insertLink, 'https://a.pl', 0, 12);
  assert.equal(text(u), '[tekst linku](https://a.pl)');
  assert.equal(picked(u), 'tekst linku');
});
