import { silentPage } from './silent.mjs';
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { Game, KEYS, GIFTS, WAVES, label } from '../src/game.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { fitCamera } from '../src/camera.js';
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const b = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const fixture = new Game();
fixture.n = WAVES;
fixture.perks = Object.keys(GIFTS).slice(0, 7);
// Stress the changing height of the inspector with every available square
// occupied. A checkerboard of types gives each piece multiple live links.
for (let x = 0; x < 8; x++)
  for (let y = 0; y < 8; y++)
    if (fixture.free(x, y)) {
      const type = KEYS[(x % 2) + 2 * (y % 2)];
      const t = fixture.create(type, x, y, 112);
      t.level = 1 + ((x * 2 + y) % 3);
      t.priority = (x + y) % 4;
      fixture.towers.push(t);
    }
fixture.connect();
const positions = fixture.towers.map((t) => [t.x, t.y, label(t.x, t.y)]);
const errors = [];
try {
  await mkdir('.qa', { recursive: true });
  const p = await silentPage(b, { reducedMotion: 'reduce' });
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((s) => {
    localStorage.setItem('gambito.v1.checkpoint', JSON.stringify(s));
  }, fixture.save());
  await p.goto(process.env.GAME_URL || 'file://' + resolve('dist/index.html'));
  await p.evaluate(() => document.fonts.ready);
  const directions = new Set();
  for (const [width, height] of [
    [1440, 900],
    [1160, 1070],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(140);
    const camera = new PerspectiveCamera(35, 1, 0.1, 80);
    fitCamera(
      camera,
      width,
      height,
      await p.locator('#frame').evaluate((node) => node.getBoundingClientRect().toJSON()),
    );
    const out = await p.evaluate((cells) => {
      const emit = (key) =>
        document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      const result = [];
      for (const [x, y, location] of cells) {
        const panel = document.querySelector('#panel');
        if (!panel.hidden) emit('Escape');
        emit('ArrowLeft');
        for (let i = 0; i < Math.abs(x - 2); i++) emit(x < 2 ? 'ArrowLeft' : 'ArrowRight');
        for (let i = 0; i < Math.abs(y - 4); i++) emit(y < 4 ? 'ArrowUp' : 'ArrowDown');
        emit('Enter');
        const box = panel.getBoundingClientRect();
        const scroll = panel.querySelector('.panel-scroll');
        const title = panel.querySelector('.pc-head span')?.innerText;
        // Measure the rendered triangle, not the top left of the card. In
        // portrait several cards legitimately occupy the same narrow space.
        const pointer = getComputedStyle(panel, '::before');
        const matrix = new DOMMatrix(pointer.transform);
        const half = parseFloat(pointer.width) / 2;
        const point = new DOMPoint(-half, 0).matrixTransform(matrix);
        result.push({
          x,
          y,
          location,
          title,
          side: panel.dataset.side,
          pack: panel.dataset.pack,
          scrollX: scroll ? scroll.scrollWidth - scroll.clientWidth : null,
          scrollY: scroll ? scroll.scrollHeight - scroll.clientHeight : null,
          bounds: [box.left, box.top, innerWidth - box.right, innerHeight - box.bottom].map(Math.round),
          tipX: box.left + panel.clientLeft + parseFloat(pointer.left) + half + point.x,
          tipY: box.top + panel.clientTop + parseFloat(pointer.top) + half + point.y,
        });
      }
      return result;
    }, positions);
    const bad = out.filter((r) => {
      if (
        !r.title?.startsWith(r.location + ' ') ||
        r.bounds.some((k) => k < 4) ||
        r.scrollX > 2 ||
        r.scrollY > 2
      )
        return true;
      const project = (dx, h, dz) => {
        const v = new Vector3(r.x - 3.5 + dx, h, r.y - 3.5 + dz).project(camera);
        return { x: ((1 + v.x) * width) / 2, y: ((1 - v.y) * height) / 2 };
      };
      const centre = project(0, 0, 0);
      const tile = project(1, 0, 0).x - centre.x;
      const type = fixture.at(r.x, r.y).type;
      // Measure against the shared, smaller footprint of all three ranks.
      const head = project(0, type === 'rook' ? 1 : 1.24, 0);
      const foot = project(0, 0, 0.34);
      if (r.side === 'above' || r.side === 'below') {
        const gap = r.side === 'above' ? head.y - r.tipY : r.tipY - foot.y;
        return Math.abs(r.tipX - centre.x) > 1 || Math.abs(gap) > 7;
      }
      const dx = (r.side === 'left' ? -1 : 1) * (r.tipX - centre.x);
      return Math.abs(r.tipY - (head.y + foot.y) / 2) > 3 || dx < 0.28 * tile || dx > 0.825 * tile;
    });
    console.log(
      engine.name(),
      width + 'x' + height,
      out.length,
      'side',
      Array.from(new Set(out.map((row) => row.side))).join(' '),
      'max overflow',
      Math.max(...out.map((r) => r.scrollY)),
      'bad',
      bad.slice(0, 2),
    );
    for (const row of out) directions.add(row.side);
    assert.equal(bad.length, 0);
    assert.equal(
      new Set(out.map((r) => [r.side, Math.round(r.tipX), Math.round(r.tipY)].join('/'))).size,
      positions.length,
    );
    if (width === 390 || width === 1440 || height === 320)
      await p.screenshot({ path: '.qa/' + engine.name() + '-anchor-' + width + '.png' });
  }
  assert.equal(directions.size, 4);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
