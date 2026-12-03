// Plays all 8 endings automatically (desktop + phone), checks console errors, saves screenshots.
// Usage: node tools/test.js [outDir]   (opens index.html straight from disk with ?test=1)
const { chromium, devices } = require('playwright');
const path = require('path'); const fs = require('fs');
const OUT = process.argv[2] || path.join(__dirname, '..', 'test-shots');
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?test=1';

// choices per decision point; D7 uses group keys: 1 stars, 2 stay, 3 oasis, 4 tracks, 5 hill
const PLANS = {
  E1: [1, 3], E2: [2, 1, 3], E3: [3, 2, 1, 1, 3],
  E4: [1, 1, 1, 2, 1, 1, 2], E5: [2, 2, 2, 3, 2, 2, 4], E6: [3, 1, 1, 1, 1, 3, 3],
  E7: [1, 2, 1, 2, 2, 1, 1], E8: [2, 1, 2, 3, 1, 2, 5]
};
const SIZES = {
  desktop: { viewport: { width: 1280, height: 720 } },
  phone: { ...devices['iPhone 13'] },
  landscape: { ...devices['iPhone 13 landscape'] }
};

async function playOne(browser, sizeName, ending, plan, shots) {
  const ctx = await browser.newContext({ ...SIZES[sizeName] });
  const page = await ctx.newPage(); const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL); await page.waitForSelector('body[data-ready="1"]');
  if (shots) await page.screenshot({ path: `${OUT}/${sizeName}-00-title.png` });
  await page.click('#btn-begin'); await page.fill('#sign-name', 'Test'); await page.click('#btn-sign');
  let step = 0, mgSeen = 0; const t0 = Date.now();
  while (Date.now() - t0 < 120000) {
    if (await page.isVisible('#ending')) break;
    if (await page.isVisible('#choices .choice')) {
      await page.waitForTimeout(150);
      if (shots) await page.screenshot({ path: `${OUT}/${sizeName}-${String(10 + step)}-choice.png` });
      await page.keyboard.press(String(plan[step])); step++;
      await page.waitForTimeout(150); continue;
    }
    if (await page.isVisible('#mg')) {
      const title = await page.textContent('#mg-title');
      if (shots) { await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/${sizeName}-${String(10 + step)}-mg${++mgSeen}.png` }); }
      if (title.startsWith('Five')) { await page.waitForTimeout(300); await page.keyboard.press(String(plan[step])); step++; }
      else await page.click('#mg-skip', { timeout: 800 }).catch(() => {});
      await page.waitForTimeout(150); continue;
    }
    await page.waitForTimeout(80);
  }
  const got = await page.evaluate(() => window.GAME.lastEnding);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${sizeName}-end-${ending}.png` });
  // check the ending card fits horizontally and nothing overflows the viewport width
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (ending === 'E8' && shots) { await page.click('#btn-end-map'); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${sizeName}-map.png`, fullPage: false }); }
  await ctx.close();
  return { ending, got, ok: got === ending, errors, overflow, secs: ((Date.now() - t0) / 1000).toFixed(1) };
}

(async () => {
  const browser = await chromium.launch();
  let fail = 0;
  for (const size of Object.keys(SIZES)) {
    for (const [ending, plan] of Object.entries(PLANS)) {
      const r = await playOne(browser, size, ending, plan, ending === 'E8' || ending === 'E6');
      const bad = !r.ok || r.errors.length || r.overflow;
      if (bad) fail++;
      console.log(`${bad ? 'FAIL' : 'ok  '} ${size.padEnd(9)} ${ending} -> ${r.got} (${r.secs}s)${r.errors.length ? ' errors: ' + r.errors.join(' | ') : ''}${r.overflow ? ' OVERFLOW' : ''}`);
    }
  }
  await browser.close();
  console.log(fail ? `${fail} failures` : 'All endings reached with no console errors.');
  process.exit(fail ? 1 : 0);
})();
