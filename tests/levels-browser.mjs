import { strict as assert } from 'node:assert';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PerspectiveCamera, Vector3 } from 'three';
import { webkit, chromium } from 'playwright';
import { silentPage } from './silent.mjs';
import { fitCamera } from '../src/camera.js';
import { Game, KEYS, label } from '../src/game.js';
const mobile = process.argv.includes('--mobile');
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const width = mobile ? 390 : 1280,
  height = mobile ? 844 : 800;
const name = engine.name() + (mobile ? '-mobile' : '-desktop') + '-ranks';
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const fixture = new Game();
fixture.gold = 2800;
fixture.perks = ['forge', 'wind', 'steel'];
fixture.n = 13;
for (const [i, key] of KEYS.entries()) assert(fixture.place(key, i * 2, 4));
const errors = [];
try {
  await mkdir('.qa', { recursive: true });
  const p = await silentPage(browser, { viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  p.setDefaultTimeout(13000);
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.addInitScript((s) => {
    if (!localStorage.getItem('gambitTD.v2.journal'))
      localStorage.setItem('gambito.v1.checkpoint', JSON.stringify(s));
  }, fixture.save());
  const open = process.env.GAME_URL || 'file://' + resolve('dist/index.html');
  const click = async (selector) => (mobile ? p.locator(selector).tap() : p.locator(selector).click());
  const hit = async (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  const saved = () =>
    p.evaluate(() => JSON.parse(localStorage.getItem('gambitTD.v2.journal'))?.worlds[0].campaign);
  const text = async (sel) => p.locator(sel).innerText();
  const camera = new PerspectiveCamera(35, 1, 0.1, 80);
  async function ready() {
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(540);
    assert.equal(await p.locator('#audio').getAttribute('aria-label'), 'Activar sonido');
    fitCamera(
      camera,
      width,
      height,
      await p.locator('#frame').evaluate((x) => x.getBoundingClientRect().toJSON()),
    );
  }
  async function point(x, y, h = 0.33) {
    const q = new Vector3(x - 3.5, h, y - 3.5).project(camera);
    await hit((width * (1 + q.x)) / 2, (height * (1 - q.y)) / 2);
  }
  const shot = async (label) => {
    await p.waitForTimeout(680);
    await p.screenshot({ path: '.qa/' + name + '-' + label + '.png' });
  };
  const panel = async (x, y, level) => {
    await p.locator('#panel:not([hidden])').waitFor();
    assert.equal(await text('#panel .pc-head span'), label(x, y) + ' · Nivel ' + level);
    assert.equal(await p.locator('#panel .pc-head .portrait').getAttribute('data-level'), String(level));
    assert.equal(await p.locator('#panel .diagram .portrait').getAttribute('data-level'), String(level));
    if (level < 3)
      assert.equal(
        await p.locator('#panel .level-preview .portrait').getAttribute('data-level'),
        String(level + 1),
      );
  };
  await p.goto(open);
  await ready();
  const gold = await text('#gold');
  await click('#help');
  await click('[data-cmd=pieces]');
  const textures = new Set();
  for (const type of KEYS) {
    const row = '.rank-card[data-piece="' + type + '"]';
    for (const level of [1, 2, 3]) {
      await click(row + ' [data-rank="' + level + '"]');
      const button = p.locator(row + ' button[aria-pressed=true]');
      assert.equal(await button.getAttribute('data-rank'), String(level));
      const price =
        level === 1 ? fixture.at(KEYS.indexOf(type) * 2, 4).spent : fixture.cost({ type, level: level - 1 });
      assert.equal(await text(row + ' .rank-price [data-compare]:not([hidden]) .cost'), String(price));
      const line = await text(row + ' .rank-stats [data-compare]:not([hidden]) .pc-stats');
      assert.ok(line.includes(String(fixture.stats({ type, level }).damage)));
      const image = p.locator(row + ' .diagram .portrait');
      const texture = await image.evaluate((el) => getComputedStyle(el).backgroundImage);
      assert(texture.startsWith('url("data:image/png'));
      textures.add(texture);
    }
  }
  assert.equal(textures.size, 12);
  await shot('guide');
  await click('#modal .close');
  assert.equal(await text('#gold'), gold);
  await p.waitForTimeout(320);
  await shot('base');
  for (const level of [2, 3]) {
    for (const [i, type] of KEYS.entries()) {
      const x = i * 2;
      await point(x, 4);
      await panel(x, 4, level - 1);
      const button = p.locator('#panel [data-cmd=upgrade]');
      await button.waitFor();
      await p.waitForTimeout(230);
      const rect = await button.boundingBox();
      await hit(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await panel(x, 4, level);
      const t = fixture.at(x, 4);
      assert(fixture.upgrade(t));
      if (level === 3) {
        await hit(rect.x + rect.width / 2, rect.y + rect.height / 2);
        await panel(x, 4, 3);
      }
      assert.deepEqual((await saved()).towers, fixture.save().towers);
      assert.equal(await text('#gold'), String(fixture.gold));
      if (type === 'knight') await shot('knight' + level);
      await click('#panel .close');
      await p.waitForTimeout(150);
    }
    await shot('rank' + level);
  }
  await p.keyboard.press('z');
  assert.equal((await saved()).towers.at(-1).level, 2);
  await point(6, 4);
  await panel(6, 4, 2);
  await click('#panel [data-cmd=upgrade]');
  await panel(6, 4, 3);
  await click('#panel [data-cmd=move]');
  await point(6, 5, 0);
  if (mobile) await point(6, 5, 0);
  assert(fixture.move(fixture.at(6, 4), 6, 5));
  assert.deepEqual((await saved()).towers, fixture.save().towers);
  await p.reload();
  await ready();
  await point(6, 5);
  await panel(6, 5, 3);
  await shot('resumed');
  assert.deepEqual(errors, []);
  console.log(
    name,
    '12 models, guide, prices, successive promotions, repeated tap, undo, move and reload OK',
  );
} finally {
  await browser.close();
}
