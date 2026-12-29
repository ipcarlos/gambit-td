import { silentPage } from './silent.mjs';
import { chromium, webkit } from 'playwright';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const mobile = process.argv.includes('--mobile');
const browser = process.argv.includes('--webkit') ? webkit : chromium;
const b = await browser.launch({
  headless: true,
  ...(browser === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const wide = { width: 1440, height: 900 };
const errors = [];
const id = '.qa/daily-' + browser.name() + (mobile ? '-mobile' : '-wide');
try {
  await mkdir('.qa', { recursive: true });
  const p = await silentPage(b, {
    viewport: mobile ? { width: 390, height: 844 } : wide,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const click = async (selector) => (mobile ? p.locator(selector).tap() : p.locator(selector).click());
  const key = (k) => p.keyboard.press(k);
  const shot = async (n) => {
    await p.waitForTimeout(770);
    await p.screenshot({ path: id + '-' + n + '.png' });
  };
  const text = (s) => p.locator(s).innerText();
  const site = process.env.GAME_URL || 'file://' + resolve('dist/index.html');
  const stored = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), k);
  p.on('pageerror', (err) => errors.push(err.message));
  p.setDefaultTimeout(16000);
  await p.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
  await p.goto(site);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(700);
  // Purchase in the main game first, then verify every field after returning.
  await key('1');
  await key('ArrowLeft');
  await key('Enter');
  assert.equal(await text('#gold'), '140');
  const backup = await stored('gambitTD.v2.journal');
  await click('#world');
  await click('[data-cmd=brief]');
  assert.match(await text('#modal'), /Peones en marcha/);
  await click('[data-cmd=trial]');
  assert.equal(await text('#gold'), '300');
  assert.equal(await text('#hp'), '1');
  assert.equal(await text('#speed'), '2×');
  await click('#speed');
  assert.equal(await text('#speed'), '3×');
  // A single poorly placed rook is insufficient.
  await key('1');
  await key('ArrowRight');
  await key('Enter');
  assert.equal(await text('#gold'), '220');
  await click('#action');
  await click('#pause');
  await click('#modal .primary');
  await p.locator('#modal[data-screen=lost] .trial-end').waitFor({ timeout: 38000 });
  await shot('lost');
  assert.match(await text('#modal'), /escapado/);
  await click('[data-cmd=replay]');
  assert.equal(await text('#gold'), '220');
  await key('ArrowRight');
  await key('Enter');
  await click('[data-cmd=sell]');
  assert.equal(await text('#gold'), '300');
  // Reproduce a known legal solution using only keyboard and the same controls.
  await key('4');
  await key('ArrowLeft');
  await key('Enter');
  await key('1');
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter']) await key(k);
  assert.equal(await text('#gold'), '20');
  await p.reload();
  await p.waitForTimeout(400);
  assert.equal(await text('#gold'), '20');
  assert.equal(await text('#hp'), '1');
  if ((await text('#speed')) === '1×') await click('#speed');
  if ((await text('#speed')) === '2×') await click('#speed');
  await click('#action');
  await p.locator('#modal[data-screen=won] .trial-end').waitFor({ timeout: 50000 });
  await shot('won');
  assert.match(await text('#modal'), /Reto resuelto/);
  assert.equal((await stored('gambitTD.daily.1')).best, 20);
  await click('[data-cmd=leaveDaily]');
  assert.equal(await text('#hp'), '20');
  assert.equal(await text('#gold'), '140');
  assert.deepEqual(await stored('gambitTD.v2.journal'), backup);
  await click('#world');
  await shot('done');
  assert.match(await text('.daily-entry'), /Resuelto/);
  assert.deepEqual(errors, []);
  console.log(
    browser.name(),
    mobile ? 'touch' : 'desktop',
    'Daily loss, refund, retry, win, reload and campaign isolation OK',
  );
} finally {
  await b.close();
}
