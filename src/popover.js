// The box of the piece, the safe area and the popup all use CSS pixels.
// Prefer the outside of the board, then the opposite side. With little
// horizontal room the short version opens just above or below the piece.
function limit(v, lo, hi) {
  return Math.max(lo, Math.min(v, Math.max(lo, hi)));
}
export function sideFor(box, space, { w, h }) {
  const { width, height, top, bottom } = space;
  const { cx, cy } = box;
  const gap = space.gap;
  const right = width - box.right - space.margin - gap;
  const left = box.left - space.margin - gap;
  const above = box.top - top - gap;
  const below = bottom - box.bottom - gap;
  const middle = width / 2;
  const outside = cx < middle ? 'left' : 'right';
  const across = outside === 'left' ? 'right' : 'left';
  const horizontal = width >= 665 || (height < 475 && width > height);
  const vertical = cy < (top + bottom) / 2 ? 'below' : 'above';
  const free = { right, left, above, below };
  if (horizontal) {
    for (const side of [outside, across]) if (free[side] >= w) return side;
  }
  if (free[vertical] >= h) return vertical;
  if (Math.max(above, below) >= h) return above > below ? 'above' : 'below';
  if (Math.max(left, right) >= w && height < 500) return left > right ? 'left' : 'right';
  return above > below ? 'above' : 'below';
}

export function coordinates(box, space, { w, h }, side) {
  const { width, top, bottom, gap, margin } = space;
  const horizontal = side === 'right' || side === 'left';
  const x = side === 'right' ? box.right + gap : side === 'left' ? box.left - gap - w : box.cx - w / 2;
  const y = side === 'above' ? box.top - h - gap : side === 'below' ? box.bottom + gap : box.cy - h * 0.45;
  const left = Math.round(limit(x, margin, width - margin - w));
  const upper = Math.round(limit(y, top, bottom - h));
  const pinX = horizontal ? (side === 'left' ? w : 0) : limit(box.cx - left, 24, w - 24);
  const pinY = horizontal ? limit(box.cy - upper, 22, h - 22) : side === 'above' ? h : 0;
  return { left, top: upper, pinX: Math.round(pinX), pinY: Math.round(pinY) };
}

export function anchor(el, box, hand, header) {
  if (el.hidden || !box) return;
  const width = innerWidth,
    height = innerHeight,
    preview = el.id === 'hint';
  const margin = width < 600 ? 8 : 12;
  const gap = width < 600 ? (width > height ? 16 : 14) : 18;
  const top = Math.max(margin, Math.ceil(header.getBoundingClientRect().bottom + 9));
  const bottom = hand.getBoundingClientRect().top - 15;
  const space = { width, height, margin, gap, top, bottom };
  const ideal =
    height < 475 && width > height
      ? limit(width * 0.408, 211, 247)
      : preview
        ? 248
        : width < 600
          ? 290
          : height < 540
            ? 252
            : limit(width * 0.216, 276, 320);
  const outside = Math.min(box.left, width - box.right) - gap - margin;
  const full = width > 860 && outside >= 258 ? Math.min(ideal, Math.floor(outside)) : ideal;
  const w = Math.min(width - 2 * margin, full);
  el.dataset.side = 'right';
  el.dataset.pack = 'full';
  el.style.setProperty('--popup-w', w + 'px');
  el.style.removeProperty('--popup-cap');
  let side = sideFor(box, space, { w, h: el.offsetHeight });
  const room = () =>
    side === 'above'
      ? box.top - gap - space.top
      : side === 'below'
        ? space.bottom - box.bottom - gap
        : space.bottom - space.top;
  if (el.offsetHeight > room() || height < 566 || width < 600) {
    el.dataset.pack = 'short';
    side = sideFor(box, space, { w, h: el.offsetHeight });
  }
  if (el.offsetHeight > room()) {
    el.dataset.pack = 'small';
    side = sideFor(box, space, { w, h: el.offsetHeight });
  }
  if (el.offsetHeight > room()) {
    // Take back the decorative margins before overlapping either the
    // treasury or the hand. This matters on a 320px-high phone.
    space.top -= 5;
    space.bottom += 7;
    space.gap = Math.min(12, space.gap);
    side = sideFor(box, space, { w, h: el.offsetHeight });
  }
  if (el.offsetHeight > room()) {
    // On very small screens it's preferable to overlap the hand briefly than
    // cover the inspected chessman. Closing always restores the same view.
    space.bottom = height - margin - 5;
    if (height < 400 && space.bottom - space.top < el.offsetHeight) space.top = margin;
    side = sideFor(box, space, { w, h: el.offsetHeight });
  }
  if (el.offsetHeight > room())
    el.style.setProperty('--popup-cap', Math.floor(Math.max(72, room() - 13)) + 'px');
  const xy = coordinates(box, space, { w: el.offsetWidth, h: el.offsetHeight }, side);
  el.dataset.side = side;
  // When the card is clamped by the HUD, leave its buttons in place and
  // incline the 15px triangular pointer towards the actual miniature.
  const horizontal = side === 'left' || side === 'right';
  const delta = horizontal ? box.cy - xy.top - xy.pinY : box.cx - xy.left - xy.pinX;
  const sign = side === 'left' || side === 'below' ? 1 : -1;
  const angle = Math.abs(delta) > 0.5 ? Math.atan((sign * delta) / 15) : 0;
  el.style.setProperty('--pin-angle', angle + 'rad');
  el.classList.toggle('pin-head', horizontal && xy.pinY <= 34);
  for (const [key, value] of Object.entries(xy)) el.style.setProperty('--float-' + key, value + 'px');
}
