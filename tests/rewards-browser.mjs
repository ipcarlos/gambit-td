import { strict as assert } from 'node:assert';
import { resolve } from 'node:path';
import { chromium, webkit } from 'playwright';
import { silentPage } from './silent.mjs';
import { Game } from '../src/game.js';

// Use a disconnected offline context. We decode the actual MP3 and check
// sample windows and levels without opening an audio output device.
const engine = process.argv.includes('--webkit') ? webkit : chromium;
const b = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader', '--mute-audio'] } : {}),
});
const g = new Game();
g.n = 3;
g.gold = 2000;
for (const move of [
  ['rook', 2, 4],
  ['bishop', 3, 4],
  ['rook', 7, 1],
  ['knight', 2, 2],
])
  assert(g.place(...move));
const errors = [];
try {
  const p = await silentPage(b, { viewport: { width: 1152, height: 720 } });
  p.setDefaultTimeout(16000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((s) => {
    localStorage.setItem('gambito.v1.checkpoint', JSON.stringify(s));
    window.cues = [];
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, 48000 * 3, 48000);
      }
      resume() {
        return Promise.resolve();
      }
    };
    const original = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (at, from, length) {
      if (this.buffer && Math.abs(this.buffer.duration - 2.44) < 0.04) {
        const samples = this.buffer.getChannelData(0),
          rate = this.buffer.sampleRate;
        let peak = 0,
          energy = 0;
        for (let j = Math.round(from * rate); j < Math.round(rate * (from + length)); j++) {
          peak = Math.max(peak, Math.abs(samples[j]));
          energy += samples[j] ** 2;
        }
        window.cues.push({
          offline: this.context instanceof OfflineAudioContext,
          from,
          length,
          rate: this.playbackRate.value,
          peak,
          rms: Math.sqrt(energy / (length * rate)),
        });
      }
      return original.apply(this, arguments);
    };
  }, g.save());
  await p.goto(process.env.GAME_URL || 'file://' + resolve('dist/index.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(650);
  assert(await p.evaluate(() => AudioContext.prototype instanceof OfflineAudioContext));
  const click = (selector) => p.locator(selector).click();
  const cues = () => p.evaluate(() => window.cues);
  const select = async () => {
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Enter');
    await p.locator('#panel [data-cmd=upgrade]').waitFor();
  };
  const setEffects = async (volume) => {
    await click('#pause');
    await p.locator('input[data-level=effects]').evaluate((node, v) => {
      node.value = v;
      node.dispatchEvent(new Event('input', { bubbles: true }));
    }, volume);
    await click('#modal .primary');
  };
  assert.equal(await p.locator('#audio').getAttribute('aria-label'), 'Activar sonido');
  await select();
  await click('#panel [data-cmd=upgrade]');
  await p.keyboard.press('z');
  assert.deepEqual(await cues(), []);
  await click('#audio');
  await setEffects(0);
  await select();
  await click('#panel [data-cmd=upgrade]');
  await p.keyboard.press('z');
  assert.deepEqual(await cues(), []);
  await setEffects(72);
  await select();
  await click('#panel [data-cmd=upgrade]');
  await click('#panel [data-cmd=upgrade]');
  await p.waitForFunction(() => window.cues.length >= 2);
  const [second, third] = await cues();
  for (const x of [second, third]) {
    assert(x.offline);
    assert.equal(x.from, 0.05);
    assert.equal(x.length, 0.54);
    assert(x.peak > 0.1 && x.peak < 0.95 && x.rms > 0.01);
  }
  assert(third.rate > second.rate);
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await p.keyboard.press('v');
  await p.keyboard.press('Space');
  await p.locator('#modal[data-screen=gift] [data-cmd=reroll]').waitFor({ timeout: 45000 });
  await click('[data-cmd=reroll]');
  assert.equal((await cues()).length, 2);
  await p.locator('[data-gift]').first().click();
  await p.waitForFunction(() => window.cues.length >= 3);
  const sounds = await cues();
  const reward = sounds[2];
  assert(reward.offline);
  assert.equal(reward.from, 0.67);
  assert.equal(reward.length, 1.72);
  assert(reward.peak > 0.1 && reward.peak < 0.95 && reward.rms > 0.01);
  assert.equal(sounds.length, 3);
  assert.deepEqual(errors, []);
  console.log(
    engine.name(),
    'silent offline context. Mute, effects at 0, 2 upgrades, reshuffle and relic claim OK',
    sounds.map((x) => [x.from, x.length, +x.rate.toFixed(2), +x.peak.toFixed(2)]),
  );
} finally {
  await b.close();
}
