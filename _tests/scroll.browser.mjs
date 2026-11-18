import assert from 'node:assert/strict';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4001';
const selector = '.prose pre, .prose table, .prose .katex-display, .prose .MathJax_Display, .prose .MJXc-display';
const cases = [['/1st/', '.katex-display'], ['/fortran-i/', 'pre'], ['/new-unsafe-primes/', 'table']];

for (const [name, engine] of [['Chromium', chromium], ['WebKit', webkit]]) {
  const browser = await engine.launch({ headless: true,
    ...(name === 'Chromium' && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const errors = [];
  try {
    for (const javaScriptEnabled of [true, false]) {
      const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 320, height: 812 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      async function assertFocusState() {
        await page.waitForFunction(({ selector, enabled }) => [...document.querySelectorAll(selector)].every(region =>
          region.tabIndex === (enabled ? (region.scrollWidth > region.clientWidth ? 0 : -1) : 0)),
        { selector, enabled: javaScriptEnabled });
      }
      async function keyboardScroll(region) {
        for (let step = 0; step < 160 && !await region.evaluate(el => el === document.activeElement); step++) {
          await page.keyboard.press(name === 'WebKit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
        }
        assert.equal(await region.evaluate(el => el === document.activeElement), true, `${name}: keyboard reaches overflowing region`);
        await page.keyboard.down('ArrowRight');
        try {
          for (let attempt = 0; attempt < 40 && !await region.evaluate(el => el.scrollLeft > 0); attempt++) {
            await page.waitForTimeout(50);
          }
          assert.ok(await region.evaluate(el => el.scrollLeft > 0), `${name}: arrow key scrolls the focused region`);
        } finally {
          await page.keyboard.up('ArrowRight');
        }
      }
      for (const [route, kind] of cases) {
        await page.setViewportSize({ width: 320, height: 812 });
        assert.equal((await page.goto(baseURL + route)).status(), 200);
        await page.evaluate(() => document.fonts.ready);
        await assertFocusState();
        const regions = page.locator(`.prose ${kind}`);
        const index = await regions.evaluateAll(elements => elements.findIndex(el => el.scrollWidth > el.clientWidth));
        assert.ok(index >= 0, `${route} has a horizontal scroll fixture`);
        await keyboardScroll(regions.nth(index));
        if (javaScriptEnabled) {
          await page.setViewportSize({ width: 1200, height: 900 });
          await assertFocusState();
          assert.equal(await regions.nth(index).getAttribute('tabindex'), '-1', `${route}: fitting content leaves the Tab sequence`);
        }
      }
      if (javaScriptEnabled) {
        await page.setViewportSize({ width: 320, height: 812 });
        await page.goto(baseURL + '/protect-test/');
        await page.evaluate(async text => {
          const { encryptText } = await import(document.querySelector('script[src$="/assets/js/protect.mjs"]').src);
          document.getElementById('ciphertext').textContent = await encryptText(text, 'test');
        }, String.raw`\[a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a+a\]`);
        await page.locator('#password').fill('test');
        await page.locator('#password').press('Enter');
        const math = page.locator('#plaintext .MJXc-display');
        await math.waitFor();
        await page.evaluate(() => new Promise(resolve => MathJax.Hub.Queue(resolve)));
        await page.evaluate(() => document.fonts.ready);
        await assertFocusState();
        assert.equal(await math.getAttribute('tabindex'), '0', 'decrypted MathJax gets keyboard focus');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'wide decrypted math stays inside its scroller');
        await keyboardScroll(math);
        await page.setViewportSize({ width: 1200, height: 900 });
        await assertFocusState();
        assert.equal(await math.getAttribute('tabindex'), '-1', 'decrypted math also leaves the Tab sequence when it fits');
      }
      await context.close();
      console.log(`PASS ${name}: keyboard scrolling ${javaScriptEnabled ? 'with overflow-only focus and dynamic math' : 'without JavaScript'}`);
    }
    assert.deepEqual(errors, [], `${name}: uncaught browser errors`);
  } finally {
    await browser.close();
  }
}
