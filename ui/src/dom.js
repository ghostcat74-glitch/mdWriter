// Małe pomocniki interfejsu: ikony, menu, komunikaty, okno pytania.
import {
  ArrowDownUp, Bold, Check, ChevronDown, ChevronRight, ChevronUp, Code, CodeXml, FileOutput, FilePlus, FileText,
  FolderMinus, FolderOpen, FolderPlus, FolderX, Heading, Image, Italic, Link, List, ListChecks, ListOrdered,
  Maximize2, Minimize2, Minus, Moon, Plus, Quote, Redo2, Save, SaveAll, SquareCode, Strikethrough, Sun, Table, Trash2,
  TriangleAlert, Undo2, X, createElement,
} from 'lucide';

import { t } from './i18n.js';

const ICONS = {
  ArrowDownUp, Bold, Check, ChevronDown, ChevronRight, ChevronUp, Code, CodeXml, FileOutput, FilePlus, FileText,
  FolderMinus, FolderOpen, FolderPlus, FolderX, Heading, Image, Italic, Link, List, ListChecks, ListOrdered,
  Maximize2, Minimize2, Minus, Moon, Plus, Quote, Redo2, Save, SaveAll, SquareCode, Strikethrough, Sun, Table, Trash2,
  TriangleAlert, Undo2, X,
};

export const $ = (selector, root = document) => root.querySelector(selector);

export function icon(name) {
  const svg = createElement(ICONS[name]);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

/** h('button', { class: 'x', onclick }, 'tekst', element) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.filter((c) => c != null));
  return el;
}

export function fillIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) el.append(icon(el.dataset.icon));
}

export function toast(message, kind = 'info') {
  const close = () => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 450);
  };
  const el = h('div', { class: `toast ${kind}` },
    h('span', { class: 'sign' }, icon(kind === 'error' ? 'TriangleAlert' : 'Check')),
    h('span', { class: 'message' }, message),
    h('button', { class: 'icon-btn', title: t('Zamknij'), 'aria-label': t('Zamknij komunikat'), onclick: close }, icon('X')));
  $('#toasts').append(el);
  void el.offsetHeight; // Stan początkowy animacji.
  el.classList.add('show');
  setTimeout(close, kind === 'error' ? 7000 : 3500);
}

/** Pytanie z przyciskami [{ value, label, class, disabled }]; „Anuluj” i Escape dają null. */
export function ask(title, text, choices) {
  const dialog = $('#confirm');
  $('h2', dialog).textContent = title;
  $('p', dialog).textContent = text;
  $('.dialog-actions', dialog).replaceChildren(
    h('button', { class: 'btn ghost', value: '' }, t('Anuluj')),
    ...choices.map((c) => h('button', { class: `btn ${c.class ?? ''}`, value: c.value, disabled: c.disabled }, c.label)));
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue || null), { once: true });
  });
}

export const confirm = async (title, text, yes) =>
  await ask(title, text, [{ value: 'yes', label: yes, class: 'ghost danger' }]) === 'yes';

/** Rozwijana lista. `fill(panel, close)` buduje zawartość przy każdym otwarciu. */
export function menu(root, fill) {
  const button = $('button', root);
  const panel = $('.panel', root);
  const outside = (e) => { if (!root.contains(e.target) && !$('#confirm').contains(e.target)) close(); };
  const isOpen = () => root.classList.contains('show');
  function close(refocus = false) {
    if (!isOpen()) return;
    root.classList.remove('show');
    panel.inert = true;
    button.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    if (refocus) button.focus();
  }
  button.addEventListener('click', () => {
    if (isOpen()) { close(); return; }
    fill?.(panel, close);
    panel.inert = false;
    root.classList.add('show');
    button.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', outside, true);
  });
  root.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(true); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...panel.querySelectorAll('button')];
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const at = items.indexOf(document.activeElement);
      items[at < 0 ? (step > 0 ? 0 : items.length - 1) : (at + step + items.length) % items.length]?.focus();
      e.preventDefault();
    }
  });
  if (!fill) panel.addEventListener('click', () => close());
}
