import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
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
const page = await browser.newPage({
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
  await page.screenshot({ path: '.qa/' + n + '.png' });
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
    assert.equal(await text('#waveNo'), '15');
    await click('#speed');
    await click('#speed');
    await click('#action');
    await page.waitForFunction(
      () => document.querySelector('#announcer').innerText.includes('rey oscuro'),
      null,
      { timeout: 30000 },
    );
    await page.waitForTimeout(1000);
    await shot('royals');
    await click('#action');
    await wait('#modal .result');
    await shot('end');
    assert.match(await text('#modal-heading'), /Victoria/);
    await page.reload();
    await wait('[data-cmd=endless]');
    await click('[data-cmd=endless]');
    assert.equal(await text('#waveNo'), '16');
    assert.match(await text('#wave'), /∞/);
    await shot('infinity');
    await click('#wave');
    await wait('.threat');
    await shot('infinity-preview');
    await click('#modal .close');
    await click('#speed');
    await click('#speed');
    await click('#action');
    await wait('#action.ice');
    await page.waitForFunction(() => document.querySelector('#waveNo').textContent === '17', null, {
      timeout: 65000,
    });
    await page.reload();
    await wait('#action');
    assert.equal(await text('#waveNo'), '17');
    await click('#pause');
    await click('#modal [data-cmd=maps]');
    await shot('infinity-atlas');
    await click('[data-map="1"]');
    assert.equal(await text('#waveNo'), '1');
    await click('#pause');
    await click('#modal [data-cmd=maps]');
    await click('[data-survival="0"]');
    assert.equal(await text('#waveNo'), '17');
    console.log('Final bosses, victory, endless, saving and switching worlds OK');
  } else if (mobile) {
    await page.locator('[data-type=queen]').tap();
    await page.touchscreen.tap(212, 414);
    await shot('touch');
    assert.match(await text('#hint'), /confirmar/);
    await page.touchscreen.tap(212, 414);
    assert.equal(await text('#gold'), '20');
    assert.equal(await text('#pairs'), '1');
    await page.touchscreen.tap(212, 405);
    await wait('#panel');
    await shot('touchpanel');
    await page.locator('#panel [data-cmd=move]').tap();
    await page.touchscreen.tap(179, 383);
    await page.touchscreen.tap(179, 383);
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
    await click('#book');
    await wait('#modal .c-row');
    assert.equal(await page.locator('.c-row').count(), 6);
    await shot('codex');
    await page.keyboard.press('Escape');
    await click('#wave');
    await wait('#modal .c-row');
    assert.match(await text('#modal'), /Peón × 8/);
    await click('[data-cmd=pieces]');
    await wait('.diagram');
    await click('#modal .close');
    await click('[data-type=bishop]');
    await cell(677, 266);
    assert.equal(await text('#gold'), '120');
    assert.equal(await text('#pairs'), '1');
    await cell(676, 247);
    await wait('#panel');
    await shot('inspect');
    await click('[data-cmd=priority]');
    assert.match(await text('#panel'), /Más vida/);
    await click('[data-cmd=upgrade]');
    assert.equal(await text('#gold'), '35');
    await click('[data-cmd=move]');
    await cell(771, 264);
    assert.equal(await text('#pairs'), '0');
    await cell(769, 247);
    await wait('#panel');
    await click('[data-cmd=sell]');
    assert.equal(await text('#gold'), '173');
    const box = await page.locator('[data-type=knight]').boundingBox();
    await page.mouse.move(box.x + 25, box.y + 55);
    await page.mouse.down();
    await page.mouse.move(677, 265, { steps: 5 });
    await page.mouse.up();
    assert.equal(await text('#gold'), '53');
    assert.equal(await text('#pairs'), '1');
    await page.reload();
    await wait('#action');
    assert.equal(await text('#gold'), '53');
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
    await click('.choice:first-child');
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
