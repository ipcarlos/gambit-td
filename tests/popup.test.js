import test from 'node:test';
import assert from 'node:assert/strict';
import { sideFor, coordinates } from '../src/popover.js';

test('La ficha conserva la distancia a la pieza y dirige la punta a su eje', () => {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
    [844, 390],
  ]) {
    const mobile = width < 600;
    const space = {
      width,
      height,
      margin: 10,
      top: mobile ? 110 : 52,
      bottom: height - (mobile ? 140 : 90),
      gap: 15,
    };
    const size = { w: width < 900 ? 244 : 300, h: height < 430 ? 180 : 218 };
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const left = width * 0.1 + width * 0.1 * i,
          top = space.top + 10 + ((space.bottom - space.top - 70) * j) / 7;
        const r = mobile ? 16 : 27;
        const box = { left: left - r, right: left + r, cx: left, cy: top + r, top, bottom: top + r * 2 };
        const side = sideFor(box, space, size);
        const xy = coordinates(box, space, size, side);
        const gap = {
          left: box.left - (xy.left + size.w),
          right: xy.left - box.right,
          above: box.top - (xy.top + size.h),
          below: xy.top - box.bottom,
        }[side];
        assert.ok(Math.abs(gap - space.gap) < 1, [width, height, i, j, side, gap].join(' '));
        assert.ok(xy.left >= space.margin && xy.left + size.w <= space.width - space.margin);
        assert.ok(xy.top >= space.top && xy.top + size.h <= space.bottom);
        if (side === 'left' || side === 'right') assert.ok(Math.abs(xy.pinY + xy.top - box.cy) <= 2);
        else assert.ok(Math.abs(xy.pinX + xy.left - box.cx) <= 2);
      }
  }
});
