import { silentPage } from './silent.mjs';
// Photograph the same geometry used in each campaign for the world selector.
// One optional art pass after changing the models, independent of production builds.
import { webkit } from 'playwright';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { MAPS } from '../src/game.js';
const browser = await webkit.launch({ headless: true });
try {
  const p = await silentPage(browser, { viewport: { width: 896, height: 546 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => {
    throw e;
  });
  await p.goto('file://' + resolve('dist/index.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({
    content: `
 header,footer,#announcer,#previewWave,#game:after,#relicTray,#effects,#veil{display:none!important}
 #frame{top:3.5vh!important;bottom:4.5vh!important}
 `,
  });
  await p.evaluate(() => window.dispatchEvent(new Event('resize')));
  for (let i = 0; i < MAPS.length; i++) {
    if (i) {
      await p.keyboard.press('m');
      await p.locator('[data-map="' + i + '"]').click();
    }
    await p.waitForTimeout(740);
    for (const mobile of [false, true]) {
      if (mobile) {
        await p.setViewportSize({ width: 556, height: 748 });
        await p.waitForTimeout(370);
      }
      const bytes = await p.screenshot();
      const r = spawnSync(
        'cwebp',
        [
          '-quiet',
          '-q',
          '88',
          '-m',
          '6',
          '-resize',
          mobile ? '360' : '624',
          '0',
          '-o',
          'assets/world-' + i + (mobile ? '-tall' : '') + '.webp',
          '--',
          '-',
        ],
        { input: bytes },
      );
      if (r.status !== 0) throw new Error(r.stderr || 'cwebp is required');
    }
    await p.setViewportSize({ width: 896, height: 546 });
  }
} finally {
  await browser.close();
}
