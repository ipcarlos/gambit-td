import { chromium, webkit } from 'playwright';
import { strict as assert } from 'node:assert';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Game } from '../src/game.js';
import { Journal } from '../src/journal.js';
import { decode } from '../src/archive.js';
import { campaign } from './campaign.js';
import { fight, invest, seeded } from './arena.mjs';

const engine = process.argv.includes('--webkit') ? webkit : chromium;
const mobile = process.argv.includes('--mobile');
const id = 'copy-' + engine.name() + (mobile ? '-mobile' : '-desktop');
const browser = await engine.launch({
  headless: true,
  ...(engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {}),
});
const url = process.env.GAME_URL || 'file://' + resolve('dist/index.html');
const key = 'gambitTD.v2.journal';
const errors = [];
const book = () => new Journal({ read: () => null, write: () => true });
const start = async (value, address = url) => {
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    hasTouch: mobile,
    isMobile: mobile,
    acceptDownloads: true,
  });
  page.setDefaultTimeout(16000);
  page.on('pageerror', (err) => {
    errors.push(err.message);
    console.log(err.stack);
  });
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(
    ({ key, value }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value));
      localStorage.setItem('gambito.v1.muted', 'true');
    },
    { key, value },
  );
  await page.goto(address);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(380);
  return page;
};
const click = (p, s) => p.locator(s).click();
const cmd = (p, s) => click(p, '[data-cmd="' + s + '"]');
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const open = async (p) => {
  await click(p, '#pause');
  await cmd(p, 'backups');
};
const load = async (p, file) => {
  const [picker] = await Promise.all([p.waitForEvent('filechooser'), cmd(p, 'openCopy')]);
  await picker.setFiles(file);
};
const shot = async (p, n) => {
  await p.waitForTimeout(540);
  await p.screenshot({ path: '.qa/' + id + '-' + n + '.png' });
  const [w, h] = await p
    .locator('#modal')
    .evaluate((node) => [node.scrollWidth - node.clientWidth, node.scrollHeight - node.clientHeight]);
  assert(w < 2, n + ' overflow ' + w + 'px');
  console.log(id, n, 'scrollY', h);
};
async function download(p) {
  const [file] = await Promise.all([p.waitForEvent('download'), cmd(p, 'exportCopy')]);
  assert.match(file.suggestedFilename(), /^Gambit-TD-\d{4}-\d{2}-\d{2}\.json$/);
  const body = await readFile(await file.path());
  return { name: file.suggestedFilename(), mimeType: 'application/json', buffer: body };
}
try {
  await mkdir('.qa', { recursive: true });
  const source = book(),
    won = campaign(),
    rand = seeded(9981);
  for (const map of [1, 2]) {
    const g = new Game(map);
    assert(g.place('rook', 0, 0));
    source.save(g);
  }
  source.save(won);
  assert(won.enterEndless());
  invest(won, 'planner', rand);
  fight(won);
  source.save(won);
  const a = await start(source.snapshot());
  await open(a);
  await shot(a, 'download');
  const file = await download(a);
  assert.deepEqual(decode(file.buffer.toString()), source.snapshot());
  await a.close();

  const target = book(),
    first = new Game(),
    third = new Game(2);
  assert(first.place('bishop', 0, 0));
  target.save(first);
  assert(third.place('queen', 0, 0));
  target.save(third);
  target.save(first);
  const p = await start(target.snapshot(), process.env.DEST_URL || url);
  const initial = await read(p);
  await open(p);
  await load(p, {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"game":"Gambit TD",'),
  });
  await p.locator('.save-error').waitFor();
  assert.deepEqual(await read(p), initial);
  await load(p, file);
  await p.locator('[data-cmd=applyCopy]').waitFor();
  await shot(p, 'preview');
  assert.deepEqual(await read(p), initial);
  await p.keyboard.press('Escape');
  assert.deepEqual(await read(p), initial);
  await load(p, file);
  for (const i of [1, 2, 0]) await p.locator('[data-import][value="' + i + '"]').uncheck();
  assert.equal(await p.locator('[data-cmd=applyCopy]').isDisabled(), true);
  await p.locator('[data-import][value="0"]').check();
  await cmd(p, 'applyCopy');
  await p.waitForFunction(() => document.querySelector('#waveNo').textContent === '32');
  const loaded = await read(p);
  assert.equal(loaded.slot, 'endless');
  assert.deepEqual(loaded.worlds[0].endless.towers, won.save().towers);
  assert.deepEqual(loaded.worlds[0].campaign, first.save());
  assert.deepEqual(loaded.worlds.slice(1), initial.worlds.slice(1));
  assert.equal(await p.locator('#relicTray button').count(), 7);
  await p.reload();
  await open(p);
  await cmd(p, 'priorCopy');
  await p.locator('[data-cmd=applyCopy]').waitFor();
  await shot(p, 'earlier');
  await cmd(p, 'applyCopy');
  await p.waitForFunction(() => document.querySelector('#waveNo').textContent === '1');
  assert.equal((await read(p)).worlds[0].endless.n, 32);
  assert.deepEqual((await read(p)).worlds[0].campaign, first.save());
  await click(p, '#action');
  await p.locator('#action.ice').waitFor();
  await open(p);
  assert.equal(await p.locator('[data-cmd="openCopy"]').isDisabled(), true);
  const active = await download(p);
  assert.deepEqual(decode(active.buffer.toString()).worlds[0].campaign, first.save());
  await p.close();

  // Winning a second campaign must not silently overwrite an earlier endless run.
  const replacement = campaign();
  source.save(replacement);
  const q = await start(source.snapshot());
  await cmd(q, 'endless');
  await q.locator('[data-screen="confirmEndless"] [data-cmd=newEndless]').waitFor();
  await shot(q, 'choose');
  assert.equal((await read(q)).worlds[0].endless.n, 32);
  await q.keyboard.press('Escape');
  await cmd(q, 'endless');
  await click(q, '[data-survival="0"]');
  assert.equal(await q.locator('#waveNo').textContent(), '32');
  await q.close();
  const v = await start(source.snapshot());
  await cmd(v, 'endless');
  await cmd(v, 'newEndless');
  assert.equal(await v.locator('#waveNo').textContent(), '31');
  assert.equal((await read(v)).worlds[0].best, 31);
  await v.close();
  assert.deepEqual(errors, []);
  console.log(
    id,
    'download, invalid file, cancel, selective restore, earlier copy, combat and two infinite runs OK',
  );
} finally {
  await browser.close();
}
