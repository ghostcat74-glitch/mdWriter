// Miękkie przewijanie kółkiem: ruch narasta od zera i łagodnie wygasa.
const STIFFNESS = 130;
const DAMPING = 2 * Math.sqrt(STIFFNESS);
const LINE = 32;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** Zwraca funkcję, która natychmiast zatrzymuje ruch. */
export function smoothScroll(el) {
  let running = false;
  let position = 0;
  let target = 0;
  let speed = 0;
  let written = 0;
  let last = 0;
  const limit = () => el.scrollHeight - el.clientHeight;
  const stop = () => { running = false; };

  function step(now) {
    if (!running) return;
    // Edytor sam koryguje przewinięcie, gdy zmierzy wysokość nowych wierszy.
    const shift = el.scrollTop - written;
    position += shift;
    target = Math.max(0, Math.min(limit(), target + shift));
    const dt = Math.min(0.032, Math.max(0, now - last) / 1000);
    last = now;
    speed += (STIFFNESS * (target - position) - DAMPING * speed) * dt;
    position += speed * dt;
    if (Math.abs(target - position) < 0.5 && Math.abs(speed) < 10) {
      position = target;
      running = false;
    }
    el.scrollTop = position;
    written = el.scrollTop;
    if (running) requestAnimationFrame(step);
  }

  el.addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.shiftKey || reduced.matches || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (!running) {
      position = target = written = el.scrollTop;
      speed = 0;
    }
    const unit = [1, LINE, el.clientHeight][e.deltaMode];
    const next = Math.max(0, Math.min(limit(), target + e.deltaY * unit));
    if (next === target && !running) return;
    e.preventDefault();
    target = next;
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(step);
  }, { passive: false });
  // Klawiatura i pasek przewijania mają pierwszeństwo.
  el.addEventListener('keydown', stop, true);
  el.addEventListener('pointerdown', stop, true);
  return stop;
}
