import { silentPage } from './silent.mjs';
import { webkit, chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
await mkdir('.qa', { recursive: true });
const url = process.env.GAME_URL || 'http://127.0.0.1:5187/';
const engine = process.argv.includes('--chrome') ? chromium : webkit;
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--mute-audio', '--enable-unsafe-swiftshader'] } : {}),
});
const wide = { viewport: { width: 1440, height: 900 } };
const a = await silentPage(browser, wide),
  b = await silentPage(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const errors = [];
for (const p of [a, b]) {
  p.setDefaultTimeout(11000);
  p.on('pageerror', (err) => {
    errors.push(err.message);
    console.log(err.message, err.stack?.slice(0, 200));
  });
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 140));
  });
}
const shot = async (p, k) => {
  await p.waitForTimeout(380);
  await p.screenshot({ path: '.qa/net-' + k + '.png' });
};
const button = (p, k) =>
  p
    .locator('[data-net="' + k + '"]')
    .first()
    .click();
const visible = (p, s) => p.locator(s).first().waitFor({ state: 'visible' });
const value = (p, s, v) =>
  p.waitForFunction(([s, v]) => document.querySelector(s)?.textContent === v, [s, v]);
const duel = process.argv.includes('--duel');
try {
  const full = process.argv.includes('--full');
  let watch;
  a.on('response', async (res) => {
    if (res.url().includes('arena.php')) {
      const room = await res.json().catch(() => null);
      if (room?.room) watch = room.room.watch;
    }
  });
  await a.goto(url);
  await a.click('#online');
  await a.fill('#netName', 'Norte');
  if (duel) await button(a, 'mode-duel');
  await shot(a, 'home');
  await button(a, 'create');
  await visible(a, '.net-code');
  console.log('Room created');
  await shot(a, 'invite');
  await b.goto((process.env.SECOND_URL || url) + new URL(a.url()).hash);
  await b.fill('#netName', 'Sur');
  await button(b, 'join');
  await Promise.all([visible(a, '#netHud'), visible(b, '#netHud')]);
  await a.click('[data-type=rook]');
  await a.mouse.click(585, 260);
  await value(a, '#gold', duel ? '140' : '60');
  if (!duel) {
    await button(b, 'give');
    await value(a, '#gold', '80');
    await a.mouse.click(585, 249);
    await a.click('#panel [data-cmd=upgrade]');
    await value(a, '#gold', '12');
    await a.keyboard.press('Escape');
  } else {
    await button(b, 'attacks');
    await shot(b, 'attacks');
    await button(b, 'attack-1');
    await value(b, '#gold', '145');
    await button(b, 'view');
    await value(b, '#gold', '140');
    await button(b, 'view');
  }
  await b.reload();
  await visible(b, '#netHud');
  await value(b, '#gold', duel ? '145' : '120');
  console.log('Joined, purchase, controls and reconnect OK');
  await shot(a, 'wide');
  await shot(b, 'mobile');
  await a.click('#action');
  await b.click('#action');
  await visible(a, '#action.ice');
  await visible(b, '#action.ice');
  await b.waitForTimeout(1700);
  await a.click('#action');
  await shot(b, 'combat');
  if (full) {
    const observer = await silentPage(browser, wide);
    assert.equal(watch?.length, 24);
    observer.on('pageerror', (err) => errors.push(err.message));
    await observer.goto(url + '#ver=' + watch);
    await shot(observer, 'spectator');
    await visible(observer, '#netHud');
    assert.equal(await observer.isDisabled('#action'), true);
    await observer.close();
    await a.click('#speed');
    await b.click('#speed');
    for (let n = 1; n < 5; n++) {
      await b.waitForFunction(
        () => document.querySelector('[data-screen=end]') || !document.querySelector('#action.ice'),
        undefined,
        { timeout: 35000 },
      );
      if (await b.locator('#arena [data-screen=end]').count()) break;
      if (await a.locator('#arena [data-net^="gift-"]').count())
        await a.locator('#arena [data-net^="gift-"]').first().click();
      await a.waitForFunction(
        () => !document.querySelector('#action.ice') && document.querySelector('#arena').hidden,
      );
      await b.waitForFunction(() => document.querySelector('#arena').hidden);
      await a.click('#action');
      await b.click('#action');
      await visible(b, '#action.ice');
    }
    await visible(a, '#arena [data-screen=end]');
    await visible(b, '#arena [data-screen=end]');
    await button(a, 'again');
    await button(b, 'again');
    await value(a, '#gold', '140');
    await value(b, '#gold', '140');
    console.log('Read-only spectator, natural defeat and rematch OK');
  }
  await a.click('#pause');
  await button(a, 'confirm');
  await button(a, 'leave');
  await visible(b, '[data-screen=end]');
  await shot(b, 'end');
  assert.match(await b.innerText('#arena'), duel ? /Victoria/ : /Derrota/);
  assert.deepEqual(errors, []);
  console.log('Both boards in combat and result OK');
} catch (e) {
  for (const [p, k] of [
    [a, 'a'],
    [b, 'b'],
  ]) {
    await shot(p, k);
    console.log(k, (await p.innerText('body')).slice(-370));
  }
  throw e;
} finally {
  await browser.close();
}
