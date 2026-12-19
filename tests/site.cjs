// Run with Node and Playwright. No build tools or test libraries are shipped to visitors.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const root = process.env.SITE_BASE || pathToFileURL(path.resolve(__dirname, '..') + '/');
const file = (name) => new URL(name, root).href;
const openReviewBylines = {
  morits: 'Haoyi Zhao, Yishan Jiang, Ji Chang, Zerui Li, Wenjun Lv',
  pmsc: 'Yishan Jiang, Haoyi Zhao, Ji Chang, Zerui Li, Yuling Li, Wenjun Lv',
};

async function test(browser) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => errors.push(request.url()));
  // Capture clipboard writes in memory so a test never overwrites the desktop clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.lastCopied = text;
        },
      },
    });
  });
  const click = (selector) => page.locator(selector).click();
  const count = (selector) => page.locator(selector).count();
  for (const language of ['index', 'zh']) {
    await page.goto(file(language + '.html'));
    await page.evaluate(() => document.fonts.ready);
    const issues = await page.evaluate(async () => {
      const links = [...document.links].filter((a) => a.getAttribute('href').startsWith('#'));
      const bad = links.filter((a) => !document.getElementById(a.hash.slice(1))).map((a) => a.href);
      for (const img of document.images) {
        if (!img.hasAttribute('src')) continue;
        img.loading = 'eager';
        try {
          await img.decode();
        } catch {
          bad.push(img.src);
        }
      }
      return bad;
    });
    assert.deepEqual(issues, []);
    assert.equal(await count('article.paper'), 5);
    assert.equal(await count('nav a'), 3);
    assert.equal(await count('header .mark, #knot'), 0);
    assert.equal(await page.locator('link[rel=icon]').getAttribute('href'),
      await page.locator('#portrait img').getAttribute('src'));
    assert.equal(await count('.whale:visible'), 2);
    assert.equal(await count('.social a'), 3);
    assert.equal(await count('#projects, [href="#projects"], .project'), 0);
    assert.doesNotMatch(await page.content(), /dblp|先进技术研究院|Institute of Advanced Technology/i);
    const schoolLinks = ['https://www.ustc.edu.cn/', 'https://www.hfut.edu.cn/'];
    for (const selector of ['.bio a[href^="https:"]', '#education h3 a']) {
      assert.deepEqual(
        await page.locator(selector).evaluateAll((links) => links.map((a) => a.href)),
        schoolLinks,
      );
    }
    const { biography } = await import('../src/profile.mjs');
    const text = biography[language === 'zh' ? 'zh' : 'en'];
    assert.deepEqual(await page.locator('.bio p').allTextContents(), text);
    assert.equal(await count('#meet, #story, .wavelet'), 0);
    assert.doesNotMatch(await page.content(), /Meet me|认识我|0:24/);
    assert.ok(
      await page.evaluate(() =>
        Array.from(document.fonts).some((f) => f.family === 'Inter' && f.status === 'loaded'),
      ),
    );
    const pitch =
      language === 'zh'
        ? /搜广推.*欢迎内推/
        : /search, advertising, and recommendation systems.*referral/;
    assert.match(text[0], pitch);
    assert.doesNotMatch(text.join(' '), /time series|low-level vision|研究方向|时间序列|低层视觉/i);
    assert.match(await page.locator('meta[name=description]').getAttribute('content'), pitch);
    const email = 'zhaohaoyi2004@gmail.com';
    assert.equal(await page.locator('.address a').textContent(), email);
    for (const link of ['.address a', '.social a[href^="mailto:"]', '.bio .referral']) {
      assert.equal(await page.locator(link).getAttribute('href'), 'mailto:' + email);
    }
    assert.equal(await count('.paper .resources a[href^="https://github.com/"]'), 3);
    assert.equal(await page.locator('#portrait img').getAttribute('src'), 'assets/haoyi.jpg');
    assert.match(await page.locator('#morits h3 a').getAttribute('href'), /id=ZIfKzboCqr$/);
    assert.match(await page.locator('#pmsc h3 a').getAttribute('href'), /id=lOtdYRh3FP$/);
    for (const [key, byline] of Object.entries(openReviewBylines)) {
      assert.equal(await page.locator('#' + key + ' .authors').innerText(), byline);
    }
    assert.equal(await count('html[data-still]'), 1);
    for (const width of [
      320, 360, 375, 390, 428, 480, 555, 560, 700, 731, 768, 820, 950, 951, 1024, 1280, 1440, 1920,
    ]) {
      await page.setViewportSize({ width, height: 844 });
      const overflow = await page.evaluate(() => {
        const boxes = ['nav', '.badges', '.filters', '#name', '.address', '.profile', '.paper-info'];
        return [
          ...(document.documentElement.scrollWidth > innerWidth ? ['page'] : []),
          ...boxes.filter((s) => {
            const el = document.querySelector(s);
            return el.scrollWidth > el.clientWidth + 2;
          }),
        ];
      });
      assert.deepEqual(overflow, [], language + ' ' + width + 'px ' + overflow);
    }
    console.log(language, 'layout checks passed');
    await page.setViewportSize({ width: language === 'zh' ? 390 : 1366, height: 864 });
    await click('#theme');
    assert.equal(await count('html[data-theme=dark]'), 1);
    await click('#theme');
    await click('#copy-name');
    assert.equal(await page.evaluate(() => window.lastCopied), '赵豪宜');
    await click('#copy-mail');
    assert.equal(
      await page.evaluate(() => window.lastCopied),
      await page.locator('.address a').textContent(),
    );
    await click('#toggle-news');
    assert.equal(await count('#news-items li:visible'), 7);
    await click('#toggle-news');
    assert.equal(await count('#news-items li:visible'), 4);
    await click('[data-category=first]');
    assert.equal(await count('.paper:visible'), 3);
    for (const [id, expected] of [
      ['time', 3],
      ['first', 3],
      ['all', 5],
      ['vision', 2],
    ]) {
      await click('[data-filter=' + id + ']');
      assert.equal(await count('.paper:visible'), expected);
    }
    await click('#news-items [href="#pmsc"]');
    assert.equal(await count('#pmsc:visible'), 1);
    for (const key of ['morits', 'pmsc', 'tfns', 'evtsr', 'evturm']) {
      await click('#' + key + ' .diagram');
      await page.locator('#viewer img').evaluate((img) => img.decode());
      await click('#plus');
      assert.ok(await page.locator('.viewport').evaluate((el) => el.scrollWidth > el.clientWidth));
      await click('#minus');
      await click('#viewer .dismiss');
      await click('#' + key + ' .bib');
      await click('#copy-bib');
      const citation = await page.evaluate(() => window.lastCopied);
      assert.match(citation, /Haoyi Zhao/);
      if (openReviewBylines[key]) {
        assert.equal(
          citation.match(/author = \{([^}]+)\}/)?.[1],
          openReviewBylines[key].replaceAll(', ', ' and '),
        );
      }
      assert.ok(citation.includes(key));
      await page.keyboard.press('Escape');
    }
    await click('#motion');
    assert.equal(await count('html[data-still]'), 0);
    if (language === 'index') {
      await page.locator('.whale').first().press('Enter');
      await page.waitForSelector('.whale[data-swimming]', { state: 'attached' });
    }
    await click('#motion');
    assert.equal(await count('.whale[data-swimming]'), 0);
    for (const id of ['education', 'research', 'about']) {
      await click('nav a[href="#' + id + '"]');
      await page.waitForFunction(
        (id) => document.querySelector('nav [aria-current]').hash === '#' + id,
        id,
      );
    }
    await click('.language');
    await page.waitForURL(file(language === 'zh' ? 'index.html' : 'zh.html'));
    console.log(language, 'interaction checks passed');
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function testMotion(browser) {
  const errors = [];
  async function open(options) {
    const page = await browser.newPage({ reducedMotion: 'no-preference', ...options });
    page.setDefaultTimeout(5000);
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.effects = [];
      document.addEventListener('animationstart', (event) =>
        window.effects.push(event.animationName),
      );
    });
    await page.goto(file('zh.html'));
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  const page = await open({ viewport: { width: 1440, height: 920 } });
  await page.waitForFunction(() => window.effects.includes('surface'));
  const link = page.locator('nav a[href="#research"]');
  await link.hover();
  await page.waitForSelector('nav[data-lit]');
  assert.ok(await page.locator('.pointer-ring.over-control').isVisible());
  const x = () => page.locator('nav').evaluate((nav) => nav.style.getPropertyValue('--mx'));
  const first = await x();
  await page.locator('nav a[href="#education"]').hover();
  await page.waitForFunction(
    (value) => document.querySelector('nav').style.getPropertyValue('--mx') !== value,
    first,
  );
  await page
    .locator('.bio p')
    .first()
    .hover({ position: { x: 5, y: 8 } });
  await page.waitForSelector('.pointer-ring', { state: 'hidden' });
  await page.mouse.click(228, 169);
  await page.waitForFunction(() => window.effects.includes('tap'));
  await page.waitForSelector('.tap-wave', { state: 'detached' });
  for (const whale of await page.locator('.whale').all()) {
    const box = await whale.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForFunction(
      (el) => el.hasAttribute('data-swimming'),
      await whale.elementHandle(),
    );
  }
  await page.locator('#theme').click();
  await page.locator('#morits').scrollIntoViewIfNeeded();
  await page.locator('#morits h3 a').hover();
  await page.waitForSelector('#morits[data-lit]');
  const transitions = await page.evaluate(() => {
    document.querySelector('[data-filter=vision]').click();
    return document.getAnimations().filter((a) => a.id === 'filter').length;
  });
  assert.equal(transitions, 2);
  await page.locator('#motion').click();
  await page.reload();
  assert.equal(await page.locator('html[data-still]').count(), 1);
  await link.hover();
  await page.mouse.click(228, 169);
  assert.equal(
    await page.locator('.tap-wave, .pointer-ring:visible, [data-lit], [data-swimming]').count(),
    0,
  );
  assert.deepEqual(await page.evaluate(() => window.effects), []);
  await page.close();

  const mobile = await open({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.touchscreen.tap(12, 340);
  await mobile.waitForFunction(() => window.effects.includes('tap'));
  const cdp = await mobile.context().newCDPSession(mobile);
  const touch = (type, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 12, y }] : [] });
  await touch('touchStart', 600);
  await touch('touchMove', 540);
  await touch('touchMove', 280);
  await touch('touchEnd');
  await mobile.waitForFunction(() => scrollY > 40);
  await mobile.waitForSelector('.tap-wave', { state: 'detached' });
  assert.equal(
    await mobile.evaluate(() => window.effects.filter((name) => name === 'tap').length),
    1,
  );
  assert.equal(await mobile.locator('.pointer-ring:visible').count(), 0);
  await mobile.close();
  assert.deepEqual(errors, []);
  console.log('Pointer, touch, motion and pause checks passed');
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN || undefined,
  });
  try {
    await test(browser);
    await testMotion(browser);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
