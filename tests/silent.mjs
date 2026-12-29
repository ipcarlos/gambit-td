// Every Playwright page gets its own fresh profile. Mute before the first
// navigation and never connect Web Audio to a speaker, even if a test uses
// the game's volume controls. This module is never bundled with the game.
export async function silentPage(browser, options) {
  const page = await browser.newPage(options);
  await page.addInitScript(() => {
    try {
      localStorage.setItem('gambito.v1.muted', 'true');
    } catch {
      // The audio guard below also works with unavailable storage.
    }
    const audio = globalThis.AudioNode?.prototype;
    if (audio) {
      const connect = audio.connect;
      audio.connect = function (destination, ...args) {
        if (destination === this.context.destination) return destination;
        return connect.call(this, destination, ...args);
      };
    }
    document.addEventListener(
      'play',
      (event) => {
        if (event.target instanceof HTMLMediaElement) event.target.muted = true;
      },
      true,
    );
  });
  return page;
}
