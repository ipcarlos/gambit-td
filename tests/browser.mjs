import { silentPage } from './silent.mjs';
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { WAVES } from '../src/game.js';
import { campaign } from './campaign.js';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const mobile = process.argv.includes('--mobile');
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const errors = [];
const variant = [
  engine.name(),
  mobile ? 'mobile' : 'wide',
  process.argv.includes('--final') ? 'ending' : 'basic',
].join('-');
const page = await silentPage(browser, {
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  hasTouch: mobile,
  isMobile: mobile,
});
page.setDefaultTimeout(16000);
page.on('pageerror', (err) => {
  errors.push(err.message);
  console.log('Error', err.stack);
});
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const click = (s) => page.locator(s).click();
const text = (s) => page.locator(s).innerText();
const shot = async (n) => {
  await page.waitForTimeout(330);
  await page.screenshot({ path: '.qa/' + variant + '-' + n + '.png' });
};
const cell = (x, y) => page.mouse.click(x, y);
const wait = async (s) => page.locator(s).first().waitFor({ state: 'visible' });
try {
  await mkdir('.qa', { recursive: true });
  const finalRound = process.argv.includes('--final');
  if (finalRound) {
    const snapshot = campaign(true).save();
    await page.addInitScript(
      (s) => localStorage.setItem('gambito.v1.checkpoint', JSON.stringify(s)),
      snapshot,
    );
  }
  await page.goto(process.env.GAME_URL || 'file://' + resolve('dist/index.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  if (finalRound) {
    assert.equal(await text('#waveNo'), String(WAVES));
    await click('#speed');
    await click('#speed');
    await click('#action');
    await page.waitForFunction(
      () => !!document.querySelector('#royals:not([hidden]) [data-enemy=king]'),
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(1000);
    await shot('royals');
    await click('#action');
    await wait('#modal .result-scene');
    await shot('end');
    assert.match(await text('#modal-heading'), /Victoria/);
    await page.reload();
    await wait('[data-cmd=endless]');
    await click('[data-cmd=endless]');
    assert.equal(await text('#waveNo'), String(WAVES + 1));
    assert.match(await text('#wave'), /∞/);
    await shot('infinity');
    await click('#survey');
    assert.equal(await page.locator('#survey').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('c');
    assert.equal(await page.locator('#survey').getAttribute('aria-pressed'), 'false');
    await click('#wave');
    await wait('.threat');
    await shot('infinity-preview');
    await click('.battle-log summary');
    assert.ok((await page.locator('.piece-result').count()) > 0);
    await page.locator('.piece-result').first().click();
    await wait('#panel[data-side]');
    assert.match(await text('#panel .performance'), /Oleada 30/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#relicTray button').count(), 7);
    if ((await text('#speed')) === '1×') {
      await click('#speed');
      await click('#speed');
    }
    await click('#action');
    await wait('#action.ice');
    await page.waitForFunction(
      (n) => document.querySelector('#waveNo').textContent === String(n),
      WAVES + 2,
      {
        timeout: 65000,
      },
    );
    await page.reload();
    await wait('#action');
    assert.equal(await text('#waveNo'), String(WAVES + 2));
    await click('#pause');
    await click('#modal [data-cmd=maps]');
    await shot('infinity-atlas');
    await click('[data-map="1"]');
    assert.equal(await text('#waveNo'), '1');
    await click('#pause');
    await click('#modal [data-cmd=maps]');
    await click('[data-survival="0"]');
    assert.equal(await text('#waveNo'), String(WAVES + 2));
    console.log('Final bosses, victory, endless, saving and switching worlds OK');
  } else if (mobile) {
    const tapSel = async (s) => page.locator(s).tap();
    const put = async (x, y) => {
      await page.touchscreen.tap(x, y);
      await page.touchscreen.tap(x, y);
    };
    await tapSel('[data-type=knight]');
    await page.touchscreen.tap(177, 410);
    await shot('touch');
    assert.match(await text('#hint'), /confirmar/);
    await page.touchscreen.tap(177, 410);
    assert.equal(await text('#gold'), '100');
    assert.equal(await text('#pairs'), '0');
    await tapSel('[data-type=bishop]');
    await put(212, 410);
    assert.equal(await text('#gold'), '0');
    assert.equal(await text('#pairs'), '1');
    await page.touchscreen.tap(212, 405);
    await wait('#panel');
    await shot('touchpanel');
    await tapSel('#panel [data-cmd=move]');
    await put(179, 383);
    assert.equal(await text('#pairs'), '1');
    await tapSel('#undo');
    assert.equal(await text('#pairs'), '1');
    await page.locator('#book').tap();
    await wait('#modal .active');
    await shot('touchbook');
    await click('#modal .close');
    await page.locator('#action').tap();
    await wait('#action.ice');
    await page.waitForTimeout(1050);
    await page.locator('#action').tap();
    assert.equal(await page.isDisabled('#action'), true);
    await shot('touchfight');
    console.log('Touch placement, relocation, links and freezing OK');
  } else {
    await click('#action');
    assert.doesNotMatch(await text('#action'), /Congelar/);
    assert.match(await text('#announcer'), /Elige una pieza/);
    await page.hover('[data-type=rook]');
    await wait('#hint .diagram');
    assert.equal(await page.locator('#hint .diagram i.reach').count(), 8);
    await shot('hover');
    await click('#book');
    await wait('#modal .c-row');
    assert.equal(await page.locator('.c-row').count(), 6);
    await shot('codex');
    await page.keyboard.press('Escape');
    await click('#wave');
    await wait('#modal .c-row');
    assert.match(await text('#modal'), /Peón × 8/);
    assert.match(await text('#modal'), /Jinete × 2/);
    await click('[data-cmd=pieces]');
    await wait('#modal .diagram');
    await click('#modal .close');
    await click('[data-type=rook]');
    await cell(585, 260);
    assert.equal(await text('#gold'), '140');
    assert.equal(await text('#pairs'), '0');
    await cell(585, 249);
    await wait('#panel');
    await shot('inspect');
    await click('[data-cmd=priority]');
    assert.match(await text('#panel'), /Más vida/);
    await click('[data-cmd=upgrade]');
    assert.equal(await text('#gold'), '72');
    await click('[data-cmd=move]');
    await cell(771, 264);
    await cell(771, 247);
    await wait('#panel');
    await click('[data-cmd=sell]');
    assert.equal(await text('#gold'), '183');
    await click('#undo');
    assert.equal(await text('#gold'), '72');
    await page.keyboard.press('z');
    await page.keyboard.press('z');
    assert.equal(await text('#gold'), '140');
    await page.keyboard.press('z');
    await click('[data-type=bishop]');
    await cell(677, 266);
    assert.equal(await text('#gold'), '40');
    assert.equal(await text('#pairs'), '1');
    await page.hover('[data-type=queen]');
    await wait('#hint.hover-tip');
    assert.match(await text('#hint'), /faltan 160/);
    await page.keyboard.press('z');
    assert.equal(await text('#pairs'), '0');
    const box = await page.locator('[data-type=knight]').boundingBox();
    await page.mouse.move(box.x + 25, box.y + 55);
    await page.mouse.down();
    await page.mouse.move(677, 265, { steps: 5 });
    await page.mouse.up();
    assert.equal(await text('#gold'), '20');
    assert.equal(await text('#pairs'), '1');
    await page.reload();
    await wait('#action');
    assert.equal(await text('#gold'), '20');
    await click('#speed');
    await click('#speed');
    assert.equal(await text('#speed'), '3×');
    await click('#action');
    await wait('#action.ice');
    await page.waitForTimeout(900);
    await click('#pause');
    await wait('#modal .primary');
    await shot('pause');
    await click('#modal .primary');
    await click('#action');
    assert.equal(await page.isDisabled('#action'), true);
    await shot('battle');
    console.log('Controls, drag, links, upgrade, save, pause and freeze OK');
    for (let n = 2; n <= 4; n++) {
      await page.waitForFunction((n) => Number(document.querySelector('#waveNo').textContent) === n, n, {
        timeout: 65000,
      });
      if (n === 4) break;
      await click('#action');
    }
    await wait('[data-gift]');
    await shot('relic');
    assert.equal(await page.locator('[data-gift]').count(), 3);
    const first = await page.locator('[data-gift]').evaluateAll((els) => els.map((el) => el.dataset.gift));
    await click('[data-cmd=reroll]');
    const second = await page.locator('[data-gift]').evaluateAll((els) => els.map((el) => el.dataset.gift));
    assert.equal(
      first.some((k) => second.includes(k)),
      false,
    );
    await page.reload();
    await wait('[data-gift]');
    assert.deepEqual(
      await page.locator('[data-gift]').evaluateAll((els) => els.map((el) => el.dataset.gift)),
      second,
    );
    await click('.choice:first-child');
    await wait('[data-owned]');
    assert.equal(await page.locator('[data-owned]').getAttribute('data-owned'), second[0]);
    await click('#relicTray button');
    await wait('#modal[data-screen=gifts] .relic');
    await page.keyboard.press('Escape');
    await click('#pause');
    await click('#modal [data-cmd=maps]');
    await shot('maps');
    await click('[data-map="1"]');
    assert.equal(await text('#gold'), '220');
    assert.equal(await text('#waveNo'), '1');
    await shot('altmap');
    console.log('Wave transitions, relic draft and map change OK');
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(e);
  await shot('failure');
  process.exitCode = 1;
} finally {
  await browser.close();
}
