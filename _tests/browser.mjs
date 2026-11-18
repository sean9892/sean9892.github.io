import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

// Install Playwright outside the repository and point PLAYWRIGHT_PATH at its index.mjs.
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4001';
const screenshots = process.env.SCREENSHOT_DIR || '/tmp/sean9892-theme-shots';
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
});
const errors = [];
const boardKey = 'archive.board.v1';
const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce' });
context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
const page = await context.newPage();
const storedBoard = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), boardKey);
const theme = () => page.locator('html').getAttribute('data-theme');
const choice = () => page.locator('html').getAttribute('data-theme-choice');
async function go(path) {
  const response = await page.goto(`${baseURL}${path}`);
  assert.equal(response.status(), 200, path);
  await page.locator('#theme-toggle').waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#background').width > 300 && !document.querySelector('#background').hidden);
  await page.evaluate(() => new Promise(requestAnimationFrame));
}
async function dispatch(code, extra = {}) {
  return page.evaluate(({ code, extra }) => {
    const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...extra });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  }, { code, extra });
}
async function unfocus() {
  await page.evaluate(() => { document.activeElement.blur(); getSelection().removeAllRanges(); });
}
async function scrollPageWithArrow() {
  await page.evaluate(() => {
    window.testScrollEnded = false;
    document.addEventListener('scrollend', () => { window.testScrollEnded = true; }, { once: true });
  });
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => scrollY > 0 && window.testScrollEnded);
}
async function backgroundFocus(focused) {
  await page.waitForFunction(expected => {
    const shade = document.querySelector('#background-shade');
    const style = getComputedStyle(shade);
    return document.body.classList.contains('background-active') === expected &&
      Number(style.opacity) === (expected ? 0 : 1) &&
      style.backdropFilter === (expected ? 'none' : 'blur(6px)');
  }, focused);
}
async function clickBackground() {
  await page.mouse.click(5, 200);
}
function assertSeeded(board) {
  const occupied = board.cells.map((cell, index) => cell ? index : -1).filter(index => index >= 0);
  const top = Math.floor(Math.min(...occupied) / board.cols);
  assert.ok(top >= Math.floor(board.rows / 2), 'seed stays in the lower half');
  assert.ok(top <= Math.floor(board.rows / 2) + 4, 'seed reaches near the midpoint');
  assert.ok(occupied.length >= board.cells.length * 0.3, 'seed fills a substantial lower-half pile');
  assert.ok(new Set(occupied.map(index => index % board.cols)).size >= board.cols * 0.8, 'pile spans the board width');
}
async function assertColoredMathContrast(selector) {
  const samples = await page.locator(`${selector} [style]`).evaluateAll(elements => elements
    .filter(el => ['red', 'blue'].includes(el.style.color)).map(el => {
      let background = el;
      while (background.parentElement && getComputedStyle(background).backgroundColor === 'rgba(0, 0, 0, 0)') background = background.parentElement;
      return { color: getComputedStyle(el).color, background: getComputedStyle(background).backgroundColor };
    }));
  assert.ok(samples.some(sample => sample.color === 'rgb(255, 0, 0)'));
  assert.ok(samples.some(sample => sample.color === 'rgb(0, 0, 255)'));
  assertTextContrast(samples, selector);
}
function assertTextContrast(samples, label) {
  const luminance = color => color.match(/\d+/g).slice(0, 3)
    .map(value => Number(value) / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  for (const sample of samples) {
    const foreground = luminance(sample.color), background = luminance(sample.background);
    const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
    assert.ok(ratio >= 4.5, `${label}: ${sample.color} on ${sample.background} contrast ${ratio}`);
  }
}

try {
  await mkdir(screenshots, { recursive: true });
  await go('/');
  const firstVisit = await storedBoard();
  assertSeeded(firstVisit);
  await page.screenshot({ path: `${screenshots}/first-visit-desktop.png` });
  await page.reload();
  await page.locator('#theme-toggle').waitFor({ state: 'visible' });
  assert.deepEqual(await storedBoard(), firstVisit, 'reload retains the initial pile');
  await go('/archive/');
  assert.deepEqual(await storedBoard(), firstVisit, 'navigation retains the initial pile');
  const mobileVisit = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: 'light', reducedMotion: 'reduce' });
  const mobilePage = await mobileVisit.newPage();
  mobilePage.on('pageerror', error => errors.push(error.message));
  await mobilePage.goto(baseURL);
  await mobilePage.waitForFunction(key => localStorage.getItem(key) !== null, boardKey);
  await mobilePage.evaluate(() => new Promise(requestAnimationFrame));
  assertSeeded(await mobilePage.evaluate(key => JSON.parse(localStorage.getItem(key)), boardKey));
  await mobilePage.screenshot({ path: `${screenshots}/first-visit-mobile.png` });
  await mobileVisit.close();
  await clickBackground();
  await dispatch('KeyR');
  const cleared = await storedBoard();
  assert.ok(cleared.cells.every(cell => cell === 0));
  await page.reload();
  await page.locator('#theme-toggle').waitFor({ state: 'visible' });
  assert.deepEqual(await storedBoard(), cleared, 'reload does not reseed a reset board');
  await go('/');
  assert.deepEqual(await storedBoard(), cleared, 'navigation does not reseed a reset board');
  await page.setViewportSize({ width: 800, height: 600 });
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).cols === 20, boardKey);
  assert.ok((await storedBoard()).cells.every(cell => cell === 0), 'resize does not reseed a reset board');
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).cols === 30, boardKey);
  assert.deepEqual(await storedBoard(), cleared, 'growing the reset board keeps it empty');
  console.log('PASS first-visit lower-half pile, saved pile persistence, and reset reseeding exclusion');

  assert.equal(await choice(), 'system');
  assert.equal(await theme(), 'dark');
  assert.equal(await page.locator('#theme-toggle').innerText(), '');
  assert.equal(await page.locator('[data-theme-icon]:visible').count(), 1);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  assert.equal(await choice(), 'system');
  await page.locator('#theme-toggle').click();
  assert.equal(await choice(), 'light');
  await page.locator('#theme-toggle').click();
  assert.equal(await choice(), 'dark');
  await go('/archive/');
  assert.equal(await theme(), 'dark');
  assert.equal(await choice(), 'dark');
  await page.locator('#theme-toggle').click();
  assert.equal(await choice(), 'system');
  assert.equal(await theme(), 'light');
  console.log('PASS system/light/dark cycle, icons, OS changes, and saved preference');

  await go('/');
  await unfocus();
  await backgroundFocus(false);
  assert.equal(await page.locator('#background-shade').getAttribute('aria-hidden'), 'true');
  assert.equal(await page.locator('#background-shade').evaluate(el => getComputedStyle(el).pointerEvents), 'none');
  assert.deepEqual(await page.evaluate(() => ['#background', '#background-shade', '.site-shell'].map(selector => getComputedStyle(document.querySelector(selector)).zIndex)), ['-1', '0', '1']);
  assert.equal(await dispatch('Space'), false, 'ordinary Space is preserved before activation');
  assert.equal(await dispatch('ArrowDown'), false, 'ordinary arrows are preserved before activation');
  const inactivePixels = await page.locator('#background').evaluate(canvas => canvas.toDataURL());
  await page.keyboard.press('x');
  await page.keyboard.press('z');
  await backgroundFocus(false);
  assert.equal(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), inactivePixels, 'X/Z cannot activate or rotate the background');
  await scrollPageWithArrow();
  await page.evaluate(() => scrollTo(0, 0));
  await clickBackground();
  await backgroundFocus(true);
  await dispatch('KeyR');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => scrollY), 0, 'active background consumes arrows instead of scrolling');
  assert.equal(await dispatch('Space'), true);
  const settled = await storedBoard();
  assert.equal(settled.cells.filter(Boolean).length, 4);
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.screenshot({ path: `${screenshots}/background-active.png` });
  const blogClip = { x: 240, y: 220, width: 450, height: 200 };
  const activeBlogPixels = await page.screenshot({ clip: blogClip });
  await page.locator('.home-header h1').click();
  await backgroundFocus(false);
  await page.screenshot({ path: `${screenshots}/background-shaded.png` });
  assert.deepEqual(await page.screenshot({ clip: blogClip }), activeBlogPixels, 'veil leaves blog content pixels unchanged');
  await scrollPageWithArrow();
  await page.evaluate(() => scrollTo(0, 0));
  await clickBackground();
  await backgroundFocus(true);
  await page.locator('#theme-toggle').click();
  await backgroundFocus(false);
  assert.equal(await choice(), 'light');
  await page.locator('#theme-toggle').press('Space');
  assert.equal(await choice(), 'dark');
  await page.locator('#theme-toggle').click();
  assert.equal(await choice(), 'system');
  assert.deepEqual(await storedBoard(), settled, 'UI actions leave the settled board unchanged');
  await page.screenshot({ path: `${screenshots}/home-light.png`, fullPage: true });
  await go('/archive/');
  assert.deepEqual(await storedBoard(), settled, 'navigation retains the settled board');
  await clickBackground();
  await backgroundFocus(true);
  await dispatch('Escape');
  await backgroundFocus(false);
  assert.equal(await dispatch('Space'), false, 'Escape restores ordinary scrolling');
  console.log('PASS click focus/veil, normal/active/restored scrolling, theme controls, drop, and persistence');

  const beforeReset = await storedBoard();
  assert.equal(await dispatch('KeyR'), false, 'R remains untouched outside background focus');
  assert.deepEqual(await storedBoard(), beforeReset);
  await clickBackground();
  assert.equal(await dispatch('KeyR', { ctrlKey: true }), false, 'Ctrl+R stays a browser shortcut');
  assert.deepEqual(await storedBoard(), beforeReset);
  assert.equal(await dispatch('KeyR', { metaKey: true }), false, 'Cmd+R stays a browser shortcut');
  assert.deepEqual(await storedBoard(), beforeReset);
  await clickBackground();
  assert.equal(await dispatch('KeyR'), true);
  await backgroundFocus(true);
  const reset = await storedBoard();
  assert.equal(reset.cols, beforeReset.cols);
  assert.equal(reset.rows, beforeReset.rows);
  assert.ok(reset.cells.every(cell => cell === 0), 'focused R saves an empty board');
  assert.equal(await dispatch('Space'), true);
  const afterResetDrop = await storedBoard();
  assert.equal(afterResetDrop.cells.filter(Boolean).length, 4, 'a new piece remains playable after reset');
  assert.equal(await dispatch('KeyR', { repeat: true }), true);
  assert.deepEqual(await storedBoard(), afterResetDrop, 'held R does not reset repeatedly');
  console.log('PASS focused R reset, continued play, repeat suppression, and browser shortcuts');

  await go('/');
  for (let tab = 0; tab < 12 && await page.evaluate(() => document.activeElement.id !== 'background-play'); tab++) await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'background-play', 'Play is reachable by Tab');
  await page.keyboard.press('Enter');
  await backgroundFocus(true);
  assert.equal(await page.locator('#background-play').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#background-help').isVisible(), true);
  await page.keyboard.press('r');
  await page.keyboard.press('Space');
  assert.equal((await storedBoard()).cells.filter(Boolean).length, 4, 'keyboard activation supports gameplay');
  await page.keyboard.press('Escape');
  await backgroundFocus(false);
  await page.keyboard.press('Enter');
  await backgroundFocus(true);
  await page.keyboard.press('Tab');
  await backgroundFocus(false);
  console.log('PASS keyboard game activation, help, Escape, and Tab exit');

  for (const route of ['/1st/', '/protect-test/']) {
    await go(route);
    assert.equal(await page.locator('#background-play').isVisible(), false, 'articles have no game control');
    const before = await storedBoard();
    await clickBackground();
    await backgroundFocus(false);
    assert.equal(await dispatch('KeyX'), false);
    assert.equal(await dispatch('Space'), false);
    assert.equal(await dispatch('KeyR'), false);
    assert.deepEqual(await storedBoard(), before, `${route} has no background input`);
  }
  await go('/protect/');
  assert.equal(await page.title(), 'Post Protector');
  assert.deepEqual(await page.locator('h1').allTextContents(), ['Post Protector']);
  const beforeTyping = await storedBoard();
  await page.locator('#plaintext').fill('X Z arrow keys and space remain text');
  await page.locator('#plaintext').press('End');
  await page.locator('#plaintext').press('Space');
  assert.match(await page.locator('#plaintext').inputValue(), /text $/);
  await page.locator('#plaintext').press('r');
  assert.match(await page.locator('#plaintext').inputValue(), /text r$/);
  assert.deepEqual(await storedBoard(), beforeTyping);
  assert.equal(await page.locator('#theme-toggle').evaluate(el => getComputedStyle(el).width), '38px');
  console.log('PASS ordinary/protected article input suppression and editable controls');

  await page.locator('#plaintext').fill('   ');
  await page.locator('#password').fill('roundtrip');
  await page.locator('#encryptBtn').click();
  await page.waitForFunction(() => document.querySelector('#meta').textContent === 'Please provide both plaintext and password.');
  assert.equal(await page.locator('#ciphertext').inputValue(), '');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'encryptBtn', 'failed encryption keeps the keyboard control');
  const formattedPlaintext = '    Indented line\nleft    right\n\tTabbed line\n\n<strong>Literal HTML</strong>\n' + 'long'.repeat(100);
  await page.locator('#plaintext').fill(formattedPlaintext + '\nRoundtrip check \\(x^2\\) and \\({\\color{red}r} + {\\color{blue}b}\\)');
  await page.locator('#password').fill('roundtrip');
  await page.locator('#encryptBtn').click();
  await page.waitForFunction(() => document.querySelector('#ciphertext').value.length > 40);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'encryptBtn', 'encryption restores the keyboard control');
  const ciphertext = await page.locator('#ciphertext').inputValue();
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: baseURL });
  await page.locator('#copyBtn').click();
  await page.waitForFunction(() => document.querySelector('#meta').textContent.includes('copied'));
  assert.equal(await page.evaluate(() => document.activeElement.id), 'copyBtn', 'copy success keeps focus');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), ciphertext);
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new DOMException('Denied', 'NotAllowedError')); });
  await page.locator('#copyBtn').click();
  await page.waitForFunction(() => document.querySelector('#meta').textContent === 'Could not copy. Select the ciphertext and copy it manually.');
  assert.equal(await page.locator('#ciphertext').inputValue(), ciphertext, 'failed copying retains ciphertext');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'copyBtn', 'copy failure keeps focus');
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => new Promise(resolve => { window.finishCopy = resolve; });
  });
  await page.locator('#copyBtn').click();
  await page.waitForFunction(() => document.querySelector('#encryptor').getAttribute('aria-busy') === 'true');
  await page.locator('#theme-toggle').focus();
  await page.evaluate(() => window.finishCopy());
  await page.waitForFunction(() => document.querySelector('#encryptor').getAttribute('aria-busy') === 'false');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'theme-toggle', 'completion does not steal focus after the user moves away');
  await go('/protect-test/');
  await page.locator('#password').fill('wrong');
  await page.locator('#password').press('Enter');
  await page.waitForFunction(() => document.querySelector('#unlock-status').textContent === 'Unable to unlock. Check the password and ciphertext.');
  assert.equal(await page.locator('#pwInput').isVisible(), true);
  assert.equal(await page.locator('#plaintext').isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'password', 'failed unlock restores password focus');
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('test');
  await page.keyboard.press('Enter');
  await page.locator('#plaintext').waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'plaintext', 'successful unlock keeps focus on the revealed post');
  await page.waitForFunction(() => document.querySelector('#plaintext .MathJax_CHTML'));
  assert.match(await page.locator('#plaintext').innerText(), /test article of password protection/);
  await go('/protect-test/');
  await page.locator('#ciphertext').evaluate((el, value) => { el.textContent = value; }, ciphertext);
  await page.locator('#password').fill('roundtrip');
  await page.locator('#password').press('Enter');
  await page.waitForFunction(() => document.querySelector('#plaintext .MathJax_CHTML'));
  assert.match(await page.locator('#plaintext').innerText(), /Roundtrip check/);
  for (const width of [1200, 320]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok((await page.locator('#plaintext').innerText()).startsWith(formattedPlaintext + '\n'), 'unlocked text preserves indentation, spaces, tabs, blank lines, and literal HTML');
    assert.equal(await page.locator('#plaintext strong').count(), 0, 'plaintext HTML stays literal');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `unlocked long plaintext wraps at ${width}px`);
  }
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.waitForFunction(() => [...document.querySelectorAll('#plaintext .MathJax_CHTML [style]')].some(el => el.style.color === 'blue'));
  const dynamicMath = () => page.evaluate(() => ({
    body: getComputedStyle(document.body).color,
    math: getComputedStyle(document.querySelector('#plaintext .MathJax_CHTML')).color,
    red: [...document.querySelectorAll('#plaintext [style]')].filter(el => el.style.color === 'red').map(el => getComputedStyle(el).color)
  }));
  const lightDynamic = await dynamicMath();
  await assertColoredMathContrast('#plaintext .MathJax_CHTML');
  assert.equal(lightDynamic.math, lightDynamic.body);
  assert.ok(lightDynamic.red.length > 0);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  const darkDynamic = await dynamicMath();
  await assertColoredMathContrast('#plaintext .MathJax_CHTML');
  assert.equal(darkDynamic.math, darkDynamic.body);
  assert.notEqual(darkDynamic.math, lightDynamic.math);
  assert.ok(darkDynamic.red.length > 0);
  assert.ok([...lightDynamic.red, ...darkDynamic.red].every(color => color === 'rgb(255, 0, 0)'));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
  console.log('PASS Encrypt/Copy, existing/new ciphertext, and MathJax colors across modes');

  for (const route of ['/protect/', '/protect-test/']) {
    await go(route);
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, colorScheme);
      const samples = await page.locator('input[placeholder], textarea[placeholder]').evaluateAll(elements => elements.map(el => ({
        color: getComputedStyle(el, '::placeholder').color,
        background: getComputedStyle(el).backgroundColor
      })));
      assert.ok(samples.length > 0);
      assertTextContrast(samples, `${route} ${colorScheme} placeholders`);
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });
  console.log('PASS protector placeholder contrast in both themes');

  await go('/1st/');
  const math = () => page.evaluate(() => ({
    body: getComputedStyle(document.body).color,
    math: getComputedStyle(document.querySelector('.katex')).color,
    blue: getComputedStyle(document.querySelector('.katex [style*="color:blue"]')).color,
    red: getComputedStyle(document.querySelector('.katex [style*="color:red"]')).color,
    filter: getComputedStyle(document.body).filter
  }));
  const lightMath = await math();
  await assertColoredMathContrast('.katex');
  assert.equal(lightMath.math, lightMath.body);
  assert.equal(lightMath.blue, 'rgb(0, 0, 255)');
  assert.equal(lightMath.red, 'rgb(255, 0, 0)');
  assert.equal(lightMath.filter, 'none');
  await page.locator('#theme-toggle').click();
  await page.locator('#theme-toggle').click();
  assert.equal(await theme(), 'dark');
  const darkMath = await math();
  await assertColoredMathContrast('.katex');
  assert.equal(darkMath.math, darkMath.body);
  assert.equal(darkMath.blue, lightMath.blue);
  assert.equal(darkMath.red, lightMath.red);
  await page.screenshot({ path: `${screenshots}/article-dark.png`, fullPage: true });
  console.log('PASS math foreground follows theme; explicit red/blue remain stable');

  await page.setViewportSize({ width: 800, height: 600 });
  await go('/');
  const fixture = { cols: 20, rows: 15, cells: Array(300).fill(0) };
  fixture.cells[14 * 20] = 'I';
  fixture.cells[13 * 20 + 9] = 'T';
  fixture.cells[14 * 20 + 19] = 'O';
  fixture.cells[4 * 20] = 'J';
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: boardKey, value: fixture });
  await go('/archive/');
  await page.setViewportSize({ width: 400, height: 400 });
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).cols === 10, boardKey);
  const smaller = await storedBoard();
  assert.equal(smaller.rows, 10);
  assert.equal(smaller.cells[9 * 10], 'I');
  assert.equal(smaller.cells[8 * 10 + 9], 'T');
  assert.equal(smaller.cells.filter(Boolean).length, 2);
  await page.setViewportSize({ width: 800, height: 600 });
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).cols === 20, boardKey);
  const larger = await storedBoard();
  assert.equal(larger.cells[14 * 20], 'I');
  assert.equal(larger.cells[13 * 20 + 9], 'T');
  assert.equal(larger.cells.filter(Boolean).length, 2);
  console.log('PASS resize retains leftmost columns and bottommost rows');

  const patternBoard = { cols: 20, rows: 15, cells: Array(300).fill(0) };
  ['I', 'O', 'S', 'Z', 'J', 'L', 'T'].forEach((type, index) => { patternBoard.cells[280 + index * 2] = type; });
  await page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: boardKey, value: patternBoard });
  await go('/');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const tiles = await page.locator('#background').evaluate(canvas => {
    const ctx = canvas.getContext('2d');
    return Array.from({ length: 7 }, (_, index) => Array.from(ctx.getImageData(index * 80 + 3, 563, 34, 34).data));
  });
  assert.equal(new Set(tiles.map(tile => tile.join(','))).size, 7, 'all shape patterns differ');
  for (const tile of tiles) for (let i = 0; i < tile.length; i += 4) {
    assert.equal(tile[i], tile[i + 1]);
    assert.equal(tile[i], tile[i + 2]);
    assert.equal(tile[i + 3], 255);
  }
  console.log('PASS seven distinct grayscale pattern tiles');

  await page.evaluate(key => localStorage.setItem(key, '{bad json'), boardKey);
  await go('/');
  assertSeeded(await storedBoard());
  for (const route of ['/', '/about/', '/archive/', '/1st/', '/fortran-i/', '/mpkc/', '/intersection-attack/',
    '/new-unsafe-primes/', '/cyclotomic/', '/llm-ctf/', '/cyclotomic2/', '/protect/', '/protect-test/']) {
    await page.setViewportSize({ width: 375, height: 812 });
    await go(route);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${route} mobile overflow`);
    if (route === '/') await page.screenshot({ path: `${screenshots}/home-mobile-dark.png`, fullPage: true });
    await page.setViewportSize({ width: 320, height: 812 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${route} narrow mobile overflow`);
    // Match Chrome's 32px default-font preference without a second browser profile.
    const enlargedText = await page.addStyleTag({ content: ':root { font-size: 32px; }' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${route} 200% default text fits a narrow viewport`);
    const themeBounds = await page.locator('#theme-toggle').boundingBox();
    assert.ok(themeBounds.x >= 0 && themeBounds.x + themeBounds.width <= 320, `${route} theme control stays onscreen with enlarged text`);
    if (route === '/new-unsafe-primes/') {
      assert.ok(await page.locator('table .katex-mathml math').count() > 0, 'scrollable table preserves accessible math');
      const scrolled = await page.locator('table').evaluate(table => { table.scrollLeft = 100; return table.scrollLeft; });
      assert.equal(scrolled, 100, 'wide table scrolls within the page');
      assert.equal(await page.evaluate(() => scrollX), 0, 'table scrolling does not pan the page');
      await page.locator('table').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${screenshots}/table-enlarged-mobile.png` });
    }
    await enlargedText.evaluate(el => el.remove());
  }
  await go('/');
  console.log('PASS malformed storage recovery, mobile page widths, and enlarged text');

  const staticPixels = await page.locator('#background').evaluate(canvas => canvas.toDataURL());
  await page.waitForTimeout(750);
  assert.equal(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), staticPixels);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await go('/1st/');
  await page.locator('#background-pause').click();
  assert.equal(await page.locator('#background-pause').innerText(), 'Resume animation');
  await page.evaluate(() => new Promise(requestAnimationFrame));
  const pausedPixels = await page.locator('#background').evaluate(canvas => canvas.toDataURL());
  await page.waitForTimeout(750);
  assert.equal(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), pausedPixels, 'pause stops automatic motion');
  await go('/archive/');
  assert.equal(await page.locator('#background-pause').innerText(), 'Resume animation', 'pause persists across pages');
  const stillPixels = await page.locator('#background').evaluate(canvas => canvas.toDataURL());
  await page.waitForTimeout(750);
  assert.equal(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), stillPixels);
  await page.locator('#background-pause').click();
  await page.waitForTimeout(750);
  assert.notEqual(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), stillPixels, 'resume restarts motion');
  console.log('PASS animation pause, navigation persistence, and resume');
  for (const route of ['/1st/', '/protect-test/']) {
    await go(route);
    const pixels = await page.locator('#background').evaluate(canvas => canvas.toDataURL());
    const before = await storedBoard();
    await dispatch('KeyX');
    await dispatch('Space');
    assert.deepEqual(await storedBoard(), before);
    await page.waitForTimeout(750);
    assert.notEqual(await page.locator('#background').evaluate(canvas => canvas.toDataURL()), pixels);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  console.log('PASS reduced-motion static background and autonomous falling on both article layouts');

  const noScripts = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
  const staticPage = await noScripts.newPage();
  assert.equal((await staticPage.goto(baseURL)).status(), 200);
  await staticPage.getByRole('link', { name: 'Archive', exact: true }).click();
  assert.ok(await staticPage.locator('.post-list a').count() > 0, 'archive navigation works without JavaScript');
  assert.equal((await staticPage.goto(`${baseURL}/1st/`)).status(), 200);
  assert.ok(await staticPage.locator('.katex').count() > 0, 'article math is rendered at build time');
  assert.equal(await staticPage.locator('#theme-toggle').isVisible(), false);
  assert.equal(await staticPage.locator('#background-controls').isVisible(), false);
  for (const route of ['/protect/', '/protect-test/']) {
    await staticPage.goto(`${baseURL}${route}`);
    assert.match(await staticPage.locator('noscript').innerText(), /JavaScript/);
  }
  await noScripts.close();
  console.log('PASS static navigation/math and protector guidance without JavaScript');

  const denied = await browser.newContext({ reducedMotion: 'reduce' });
  await denied.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Denied', 'SecurityError'); } }));
  const deniedPage = await denied.newPage();
  deniedPage.on('pageerror', error => errors.push(error.message));
  await deniedPage.goto(baseURL);
  await deniedPage.locator('#theme-toggle').click();
  assert.equal(await deniedPage.locator('html').getAttribute('data-theme-choice'), 'light');
  assert.equal(await deniedPage.locator('#background').getAttribute('hidden'), null);
  await denied.close();
  console.log('PASS denied storage leaves theme and background working');

  const bags = await browser.newContext({ viewport: { width: 1600, height: 1600 }, reducedMotion: 'reduce' });
  // Fix spawn placement so fourteen drops cannot fill a row or reach the ceiling.
  await bags.addInitScript(() => { Math.random = () => 0; });
  const bagPage = await bags.newPage();
  bagPage.on('pageerror', error => errors.push(error.message));
  await bagPage.goto(baseURL);
  await bagPage.locator('#theme-toggle').waitFor({ state: 'visible' });
  await bagPage.mouse.click(5, 200);
  await bagPage.waitForFunction(() => document.body.classList.contains('background-active'));
  await bagPage.keyboard.press('r');
  let previous = await bagPage.evaluate(key => JSON.parse(localStorage.getItem(key)), boardKey);
  const sequence = [];
  for (let drop = 0; drop < 14; drop++) {
    await bagPage.keyboard.press('Space');
    const current = await bagPage.evaluate(key => JSON.parse(localStorage.getItem(key)), boardKey);
    const added = current.cells.filter((cell, index) => cell !== previous.cells[index]);
    assert.equal(added.length, 4, 'each hard drop settles four cells without clearing or resetting');
    assert.equal(new Set(added).size, 1, 'new cells belong to one piece');
    sequence.push(added[0]);
    previous = current;
  }
  const allTypes = ['I', 'O', 'S', 'Z', 'J', 'L', 'T'].sort();
  assert.deepEqual(sequence.slice(0, 7).sort(), allTypes);
  assert.deepEqual(sequence.slice(7).sort(), allTypes);
  await bags.close();
  console.log('PASS consecutive seven-piece bags each contain every shape');

  const held = await browser.newContext({ viewport: { width: 400, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce' });
  await held.addInitScript(() => { Math.random = () => 0; });
  const heldPage = await held.newPage();
  heldPage.on('pageerror', error => errors.push(error.message));
  await heldPage.goto(baseURL);
  await heldPage.locator('#theme-toggle').waitFor({ state: 'visible' });
  await heldPage.mouse.click(5, 200);
  await heldPage.waitForFunction(() => document.body.classList.contains('background-active'));
  await heldPage.keyboard.press('r');
  await heldPage.keyboard.press('x');
  const lowestWhitePixel = () => heldPage.locator('#background').evaluate(canvas => {
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    for (let offset = data.length - 4; offset >= 0; offset -= 4) {
      if (data[offset] === 255 && data[offset + 1] === 255 && data[offset + 2] === 255) return Math.floor(offset / 4 / canvas.width);
    }
    return -1;
  });
  async function waitForLowerPixel(previous, message) {
    const deadline = Date.now() + 2000;
    let y = await lowestWhitePixel();
    while (y <= previous && Date.now() < deadline) {
      await heldPage.waitForTimeout(30);
      y = await lowestWhitePixel();
    }
    assert.ok(y > previous, message);
    return y;
  }
  await heldPage.evaluate(() => new Promise(requestAnimationFrame));
  const startY = await lowestWhitePixel();
  assert.ok(startY >= 0);
  await heldPage.keyboard.down('ArrowDown');
  await heldPage.keyboard.down('ArrowLeft');
  const togetherY = await waitForLowerPixel(startY + 40, 'soft drop repeats while horizontal movement is held');
  await heldPage.keyboard.up('ArrowLeft');
  await waitForLowerPixel(togetherY, 'releasing horizontal movement keeps soft drop held');
  await heldPage.keyboard.up('ArrowDown');
  await heldPage.keyboard.down('ArrowDown');
  await heldPage.waitForTimeout(100);
  await heldPage.locator('.home-header h1').click();
  await heldPage.waitForFunction(() => !document.body.classList.contains('background-active'));
  await heldPage.evaluate(() => new Promise(requestAnimationFrame));
  const stoppedY = await lowestWhitePixel();
  await heldPage.waitForTimeout(200);
  assert.equal(await lowestWhitePixel(), stoppedY, 'UI click cancels held-key repeat before key release');
  await heldPage.keyboard.up('ArrowDown');
  await heldPage.mouse.click(5, 200);
  await heldPage.keyboard.down('ArrowDown');
  await heldPage.keyboard.press('r');
  await heldPage.evaluate(() => new Promise(requestAnimationFrame));
  const resetY = await lowestWhitePixel();
  await heldPage.waitForTimeout(200);
  assert.equal(await lowestWhitePixel(), resetY, 'reset cancels held-key repeat');
  assert.equal(await heldPage.evaluate(() => document.body.classList.contains('background-active')), true);
  await heldPage.keyboard.up('ArrowDown');
  await held.close();
  console.log('PASS simultaneous movement/drop holds, independent release, and UI-click cancellation');
  assert.deepEqual(errors, [], 'uncaught browser errors');
  console.log(`Browser checks passed. Screenshots: ${screenshots}`);
} finally {
  await browser.close();
}
