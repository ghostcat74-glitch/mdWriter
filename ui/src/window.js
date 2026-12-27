// Okno bez ramki Windows: własne przyciski i tryb jasny/ciemny.
import { appWindow } from './api.js';
import { $, icon } from './dom.js';
import { t } from './i18n.js';

const BACKGROUND = { light: '#efeee8', dark: '#262626' };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

async function toggleFullscreen() {
  await appWindow.setFullscreen(!await appWindow.isFullscreen());
}

async function toggleMaximize() {
  if (await appWindow.isFullscreen()) await appWindow.setFullscreen(false);
  else await appWindow.toggleMaximize();
}

export function bindWindow(onError) {
  const size = $('#win-size');
  const refresh = async () => {
    const large = await appWindow.isFullscreen() || await appWindow.isMaximized();
    const label = t(large ? 'Przywróć rozmiar' : 'Powiększ na cały ekran (F11 ukrywa też pasek zadań)');
    size.replaceChildren(icon(large ? 'Minimize2' : 'Maximize2'));
    size.title = label;
    size.setAttribute('aria-label', label);
  };
  $('#win-min').addEventListener('click', () => appWindow.minimize().catch(onError));
  $('#win-close').addEventListener('click', () => appWindow.close().catch(onError));
  size.addEventListener('click', () => toggleMaximize().catch(onError));
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'F11') return;
    e.preventDefault();
    if (!e.repeat) toggleFullscreen().catch(onError);
  }, true);
  appWindow.onResized(() => refresh().catch(() => {}));
  refresh().catch(onError);
}

export function applyTheme(theme, animate = false) {
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    $('#theme').setAttribute('aria-checked', String(theme === 'dark'));
  };
  if (animate && !reduced.matches) document.startViewTransition(apply);
  else apply();
  // Tło okna widać przez chwilę przy zmianie rozmiaru, a motyw okna steruje menu systemowym.
  appWindow.setBackgroundColor(BACKGROUND[theme]).catch(() => {});
  appWindow.setTheme(theme).catch(() => {});
}
