import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'msedge', headless: true });
const origin = process.env.TEST_URL || 'http://127.0.0.1:4321/green-paradise/';
const output = 'output/playwright';
await mkdir(output, { recursive: true });
const results = [];
const run = async (name, action) => {
  try { await action(); results.push({ name, pass: true }); console.log(`PASS ${name}`); }
  catch (error) { results.push({ name, pass: false, error: error.message }); console.error(`FAIL ${name}: ${error.message}`); }
};
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const failedResources = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', response => { if (response.status() >= 400) failedResources.push(`${response.status()} ${response.url()}`); });
await page.goto(origin, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

// Catches: form accidentally making a request, saving values or interpreting HTML.
await run('project card remains local, validates and displays input as text', async () => {
  const requests = [];
  const listener = request => requests.push({ url: request.url(), data: request.postData() });
  page.on('request', listener);
  await page.locator('#assemble-card').click({ timeout: 3000 });
  assert.equal(await page.locator('#client-name').getAttribute('aria-invalid'), 'true');
  assert.equal(await page.locator('#client-name').evaluate(el => el === document.activeElement), true);
  const literal = '<b>Анна</b>';
  await page.locator('#client-name').fill(literal);
  await page.locator('#client-contact').fill('@anna_private_test');
  await page.locator('#client-description').fill('Терраса и дорожки');
  assert.equal(await page.locator('#card-name').innerText(), literal);
  assert.equal(await page.locator('#card-name b').count(), 0);
  await page.locator('#assemble-card').click();
  assert.match(await page.locator('#form-status').innerText(), /не отправлена/);
  assert.equal(page.url(), origin);
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert.equal(requests.some(r => /anna_private_test|Терраса|%40anna/.test(r.url + r.data)), false);
  assert.equal(requests.filter(r => r.data).length, 0);
  page.off('request', listener);
});

await run('gallery changes view and lightbox returns focus after Escape', async () => {
  const gallery = page.locator('[data-gallery="family"]');
  await gallery.locator('.gallery-next').click({ timeout: 3000 });
  assert.equal(await gallery.locator('[data-slide="1"]').isVisible(), true);
  assert.equal(await gallery.locator('[data-slide="0"]').isVisible(), false);
  await gallery.locator('.gallery-enlarge').click();
  assert.equal(await page.locator('dialog').isVisible(), true);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator('dialog').evaluate(el => el.contains(document.activeElement)), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').isVisible(), false);
  assert.equal(await gallery.locator('.gallery-enlarge').evaluate(el => el === document.activeElement), true);
});

// Catches: a delayed dialog close event stealing focus from the next interaction.
await run('closing a gallery does not steal subsequent keyboard focus', async () => {
  await page.locator('[data-gallery="family"] .gallery-enlarge').click();
  await page.evaluate(() => {
    document.querySelector('dialog').close();
    document.querySelector('[data-step="0"]').focus();
  });
  const focused = await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return document.activeElement.id;
  });
  assert.equal(focused, 'step-tab-0');
});

await run('process tabs support keyboard and expose the associated result', async () => {
  const first = page.locator('[data-step="0"]');
  await first.focus({ timeout: 3000 });
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('[data-step="1"]').getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('[data-step-panel="1"]').isVisible(), true);
  assert.equal(await page.locator('[data-step-panel="0"]').isVisible(), false);
  await page.keyboard.press('End');
  assert.equal(await page.locator('[data-step="3"]').getAttribute('aria-selected'), 'true');
});

await run('plant pins reveal a readable explanation on click', async () => {
  const button = page.locator('[data-plant="0"]');
  await button.click({ timeout: 3000 });
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  assert.equal(await page.locator('#plant-0').isVisible(), true);
});

await run('hero has a working pause and respects reduced motion', async () => {
  await page.locator('[data-hero]').scrollIntoViewIfNeeded();
  const button = page.locator('.motion-toggle');
  await button.click({ timeout: 3000 });
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('[data-hero] picture').evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

await run('responsive layouts do not overflow and mobile navigation works', async () => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${width}px overflow`);
    if (width === 390) {
      await page.locator('.menu-toggle').click({ timeout: 3000 });
      assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'true');
      await page.locator('#navigation a[href="#services"]').click();
      assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
      assert.equal(await page.locator('[data-hero] picture').evaluate(el => getComputedStyle(el).animationName), 'none');
      await page.locator('[data-gallery="natural"]').scrollIntoViewIfNeeded();
      for (const pin of await page.locator('.plant-pin').all()) {
        assert.equal(await pin.evaluate(el => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }), true, 'plant pin is covered by another control');
      }
    }
  }
});

await run('all six views and content remain available without JavaScript; form cannot submit', async () => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const plain = await context.newPage();
  await plain.goto(origin);
  assert.equal(await plain.locator('[data-slide]:visible').count(), 6);
  assert.equal(await plain.locator('[data-step-panel]:visible').count(), 4);
  assert.equal(await plain.locator('#assemble-card').isDisabled(), true);
  await plain.locator('#client-contact').fill('never_send_private_data');
  await plain.locator('#client-contact').press('Enter');
  assert.equal(plain.url(), origin);
  await context.close();
});

await run('text enlarged to 200 percent remains within a narrow viewport', async () => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await page.evaluate(async () => { await document.fonts.ready; await new Promise(requestAnimationFrame); });
  try {
    const layout = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
    assert.equal(layout.scroll <= layout.width, true, JSON.stringify(layout));
  } finally {
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});

if (process.env.CAPTURE === '1') {
  // One batched visual round, with fonts settled and ambient movement disabled.
  await page.goto(origin, { waitUntil: 'networkidle' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [name, width, height] of [['desktop', 1440, 1000], ['mobile', 390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const image of document.images) image.loading = 'eager';
      await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
    });
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => [...document.images].filter(el => el.getBoundingClientRect().width > 0).every(el => el.complete && el.naturalWidth > 0));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${output}/${name}.png`, fullPage: true });
  }
}

await run('automated accessibility check reports no serious or critical violations', async () => {
  await page.addScriptTag({ content: await readFile('node_modules/axe-core/axe.min.js', 'utf8') });
  const audit = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } }));
  await writeFile(`${output}/accessibility.json`, JSON.stringify(audit.violations, null, 2));
  assert.deepEqual(audit.violations.filter(v => ['serious', 'critical'].includes(v.impact)).map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })), []);
});
await run('no uncaught JavaScript errors', async () => assert.deepEqual(errors, []));
await run('all requested local resources load successfully', async () => assert.deepEqual(failedResources, []));
await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
await browser.close();
if (results.some(r => !r.pass)) process.exitCode = 1;
