// The combat loop never awaits a flourish. Interrupted transitions retire their
// listeners so a quick reopen can't finish a stale fade and hide the new view.
const preference = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => preference.matches;
const current = new WeakMap();
const enter = 'cubic-bezier(.16,.76,.22,1)';
const out = 'cubic-bezier(.32,0,.68,.5)';
const leaving = new WeakSet();

export function animate(el, frames, duration = 210, delay = 0, easing = enter, done) {
  if (!el) return;
  const prior = current.get(el);
  if (prior) {
    prior.onfinish = null;
    prior.cancel();
    current.delete(el);
  }
  if (reduced() || typeof el.animate !== 'function') {
    done?.();
    return;
  }
  const a = el.animate(frames, { duration, delay, easing, fill: 'backwards' });
  current.set(el, a);
  a.onfinish = () => {
    if (current.get(el) !== a) return;
    current.delete(el);
    done?.();
  };
  return a;
}
export function appear(el, visible, { duration = 170, y = 8, scale = 0.96 } = {}) {
  if (visible) {
    if (!el.hidden && !leaving.has(el)) return;
    el.hidden = false;
    el.inert = false;
    leaving.delete(el);
    animate(
      el,
      [
        { opacity: 0, translate: '0 ' + y + 'px', scale },
        { opacity: 1, translate: '0 0', scale: 1 },
      ],
      duration,
    );
  } else {
    if (el.hidden || leaving.has(el)) return;
    el.inert = true;
    leaving.add(el);
    animate(
      el,
      [
        { opacity: 1, scale: 1 },
        { opacity: 0, scale, translate: '0 ' + y * 0.56 + 'px' },
      ],
      duration * 0.7,
      0,
      out,
      () => {
        el.hidden = true;
        leaving.delete(el);
      },
    );
  }
}
export function pulse(el, size = 1.07) {
  animate(el, [{ scale: 1 }, { scale: size, offset: 0.36 }, { scale: 1 }], 235);
}
export function deal(nodes, gap = 47, offset = 0) {
  if (reduced()) return;
  [...nodes].forEach((el, i) => {
    animate(
      el,
      [
        { opacity: 0, scale: 0.82, translate: '0 22px' },
        { opacity: 1, translate: '0 -3px', scale: 1.034, offset: 0.7 },
        { opacity: 1, scale: 1, translate: '0 0' },
      ],
      310,
      offset + gap * Math.min(i, 7),
    );
  });
}
export function reveal(overlay, dialog, prior, next) {
  if (!next) {
    if (!prior) return;
    dialog.inert = true;
    overlay.classList.add('exiting');
    animate(
      dialog,
      [
        { opacity: 1, translate: '0 0', scale: 1 },
        { opacity: 0, translate: '0 15px', scale: 0.94 },
      ],
      150,
      0,
      out,
    );
    animate(overlay, [{ opacity: 1 }, { opacity: 0 }], 185, 0, 'ease-out', () => {
      overlay.hidden = true;
      dialog.replaceChildren();
      overlay.classList.remove('exiting');
      dialog.inert = false;
    });
    return;
  }
  overlay.classList.remove('exiting');
  dialog.inert = false;
  overlay.hidden = false;
  if (!prior) animate(overlay, [{ opacity: 0 }, { opacity: 1 }], 200);
  const books = ['guide', 'pairs', 'pieces', 'wave', 'gifts'];
  if (books.includes(prior) && books.includes(next)) {
    const d = books.indexOf(next) > books.indexOf(prior) ? 1 : -1;
    animate(
      dialog,
      [
        { opacity: 0.48, translate: d * 12 + 'px 0' },
        { opacity: 1, translate: '0 0' },
      ],
      180,
    );
  } else {
    animate(
      dialog,
      [
        { opacity: 0, scale: 0.86, translate: '0 30px' },
        { opacity: 1, scale: 1.013, translate: '0 -3px', offset: 0.72 },
        { opacity: 1, scale: 1, translate: '0 0' },
      ],
      290,
    );
  }
  deal(
    dialog.querySelectorAll(
      '.world,.choice,.prize,.medals i,.end-stats span,.guide-row,.c-row,.victory-actions,.atlas-tile,.slot-row',
    ),
    next === 'gift' ? 90 : 42,
    55,
  );
}
export function fly(source, end) {
  if (reduced() || !source || !end) return;
  const a = source.getBoundingClientRect(),
    b = end.getBoundingClientRect();
  const ghost = source.cloneNode(true);
  ghost.classList.add('collecting');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.style.cssText +=
    ';position:fixed;z-index:18;pointer-events:none;inset:auto;left:' +
    a.x +
    'px;top:' +
    a.y +
    'px;width:' +
    a.width +
    'px;height:' +
    a.height +
    'px;animation:none;transform:none;display:block';
  document.body.append(ghost);
  const dx = b.x + b.width / 2 - a.x - a.width / 2,
    dy = b.y + b.height / 2 - a.y - a.height / 2;
  const ratio = Math.min(b.width / a.width, b.height / a.height);
  animate(
    ghost,
    [
      { transform: 'scale(1)' },
      { transform: 'translate(0,-20px) rotate(-8deg) scale(1.13)', offset: 0.23 },
      { transform: 'translate(' + dx * 0.45 + 'px,' + (dy * 0.74 - 45) + 'px) scale(.67)', offset: 0.62 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + ratio + ')' },
    ],
    566,
    0,
    'cubic-bezier(.38,.02,.59,1)',
    () => {
      ghost.remove();
      pulse(end, 1.42);
    },
  );
}
export function replaceWorld() {
  const light = document.querySelector('#veil');
  if (!light || reduced()) return;
  animate(light, [{ opacity: 0.76 }, { opacity: 0 }], 500, 0, 'ease-out');
  animate(
    document.querySelector('#scene'),
    [
      { opacity: 0.22, scale: 1.04 },
      { opacity: 1, scale: 1 },
    ],
    420,
  );
  deal(document.querySelectorAll('#hand .card'), 46, 50);
}
export function phase(el) {
  animate(
    el,
    [
      { opacity: 0, scale: 0.92 },
      { opacity: 1, scale: 1.03, offset: 0.75 },
      { opacity: 1, scale: 1 },
    ],
    230,
  );
}
