import { webkit, chromium } from 'playwright';
import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import { Game, MAPS, KEYS, label, GIFTS, WAVES } from '../src/game.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { fitCamera } from '../src/camera.js';

// Keyboard navigation alone cannot catch a crown stealing a click from the
// rank behind it. Project the base and middle of every occupied square, send
// pointer events to the browser's real hit targets and check the card shown.
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const errors = [];
const b = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const sizes = [
  [1440, 900],
  [1024, 768],
  [820, 1180],
  [390, 844],
  [375, 667],
  [320, 568],
  [844, 390],
  [568, 320],
  [667, 375],
  [640, 615],
  [476, 844],
  [1024, 512],
  [740, 640],
];
function project(w, h, frame, towers, heights) {
  const cam = new PerspectiveCamera(35, 1, 0.1, 80);
  fitCamera(cam, w, h, frame);
  return heights.flatMap((height) =>
    towers.map((t) => {
      const point = new Vector3(t.x - 3.5, height, t.y - 3.5).project(cam);
      return {
        x: (1 + point.x) * 0.5 * w,
        y: (1 - point.y) * 0.5 * h,
        name: label(t.x, t.y),
        type: t.type,
        promote: height > 0.5 && t.level === 2,
      };
    }),
  );
}

let count = 0;
try {
  for (const [map, world] of MAPS.entries()) {
    const g = new Game(map);
    g.n = WAVES;
    g.perks = Object.keys(GIFTS).slice(0, 7);
    g.gold = 995;
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++)
        if (g.free(x, y)) {
          const t = g.create(KEYS[(x % 2) + 2 * (y % 2)], x, y, 224);
          t.level = 1 + ((x * 2 + y) % 3);
          t.priority = (x + y) % 4;
          g.towers.push(t);
        }
    g.connect();
    const p = await b.newPage({ reducedMotion: 'reduce', hasTouch: true });
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript((s) => {
      localStorage.setItem('gambito.v1.muted', 'true');
      localStorage.setItem('gambito.v1.checkpoint', JSON.stringify(s));
    }, g.save());
    await p.goto(process.env.GAME_URL || 'file://' + resolve('dist/index.html'));
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(510);
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(170);
      const frame = await p.locator('#frame').evaluate((x) => x.getBoundingClientRect().toJSON());
      const cells = project(w, h, frame, g.towers, [0.32, 0.62]);
      const bad = await p.evaluate((cells) => {
        const failures = [];
        const panel = document.querySelector('#panel'),
          hint = document.querySelector('#hint');
        const hud = document.querySelector('.hud').getBoundingClientRect();
        const off = (r) => r.left < 3 || r.top < 3 || innerHeight - r.bottom < 3 || innerWidth - r.right < 3;
        for (const { x, y, name, type, promote } of cells) {
          const emit = (kind, tag = 'mouse') =>
            document.elementFromPoint(x, y)?.dispatchEvent(
              new PointerEvent(kind, {
                bubbles: true,
                cancelable: true,
                isPrimary: true,
                pointerType: tag,
                clientX: x,
                clientY: y,
                button: 0,
              }),
            );
          const covers = (r) => r.left < x && r.right > x && r.top < y && r.bottom > y;
          const matches = (node) =>
            !node.hidden &&
            node.querySelector('.pc-head span')?.innerText.startsWith(name + ' ') &&
            node.dataset.piece === type;
          emit('pointermove');
          const tip = hint.getBoundingClientRect();
          if (!matches(hint) || off(tip) || covers(tip)) failures.push([name, 'hover']);
          emit('pointerup', innerWidth < 750 ? 'touch' : 'mouse');
          const r = panel.getBoundingClientRect();
          if (!matches(panel) || off(r) || covers(r)) failures.push([name, 'click']);
          if (r.top < hud.bottom && r.left < hud.right && r.right > hud.left)
            failures.push([name, 'treasury']);
          for (const node of panel.querySelectorAll('button')) {
            const u = node.getBoundingClientRect();
            if (
              u.width &&
              !node.contains(document.elementFromPoint(u.x + u.width * 0.5, u.y + u.height * 0.5))
            )
              failures.push([name, node.dataset.cmd]);
          }
          if (promote && matches(panel)) {
            const upgrade = panel.querySelector('[data-cmd=upgrade]');
            const rect = upgrade.getBoundingClientRect();
            upgrade.click();
            const under = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
            if (!under?.closest('button.level-cap:disabled'))
              failures.push([name, 'double tap', under?.textContent?.slice(0, 20)]);
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
          } else if (!panel.hidden)
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        return failures;
      }, cells);
      assert.deepEqual(bad, [], world.name + ' ' + w + '×' + h + ' ' + JSON.stringify(bad.slice(0, 4)));
      // A real pointer sequence in each aspect ratio also catches controls
      // intercepting pointerdown or a stale hover stuck after switching cells.
      const spot = cells[Math.floor(g.towers.length * 0.45)];
      if (w > h) await p.mouse.click(spot.x, spot.y);
      else await p.touchscreen.tap(spot.x, spot.y);
      await p.locator('#panel').waitFor({ state: 'visible', timeout: 3000 });
      assert.ok((await p.locator('#panel .pc-head span').innerText()).startsWith(spot.name + ' '));
      await p.keyboard.press('Escape');
      count += cells.length;
    }
    console.log(engine.name(), world.name, g.towers.length, 'pieces', sizes.length, 'viewports OK');
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(count, 'picks plus', MAPS.length * sizes.length, 'mouse/touch sequences OK');
} finally {
  await b.close();
}
