// Collects every spoken line (speaker + text + clip key) by playing many random games in test mode.
// Usage: node tools/voice-lines.js [runs]  ->  writes tools/voice-lines.json
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs'); const vm = require('vm');
const RUNS = +process.argv[2] || 40;
const url = 'file://' + path.resolve(__dirname, '..', 'index.html') + '?test=1';
(async () => {
  const lines = new Map();
  const OUT = path.join(__dirname, 'voice-lines.json');
  if (fs.existsSync(OUT)) JSON.parse(fs.readFileSync(OUT, 'utf8')).forEach(l => lines.set(l.key, l)); // keep lines found earlier
  const b = await chromium.launch();
  for (let r = 0; r < RUNS; r++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    await p.addInitScript(() => { window.__voiceCapture = []; Math.random = (() => { let s = Date.now() % 2147483647 || 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })(); });
    await p.goto(url); await p.waitForSelector('body[data-ready]');
    await p.click('#btn-begin'); await p.fill('#sign-name', 'Player'); await p.click('#btn-sign');
    const t0 = Date.now();
    while (Date.now() - t0 < 60000) {
      if (await p.isVisible('#ending')) { await p.waitForTimeout(300); break; }
      const n = await p.locator('#choices li').count();
      if (n) { await p.keyboard.press(String(1 + Math.floor(Math.random() * n))); }
      else if (await p.isVisible('#mg')) {
        const title = await p.textContent('#mg-title').catch(() => '');
        if (/school/i.test(title) || r % 2) await p.keyboard.press(String(1 + Math.floor(Math.random() * 5)));
        else if (r % 5 === 0) await p.click('#mg-skip').catch(() => {});
      }
      await p.waitForTimeout(60);
    }
    for (const l of await p.evaluate(() => window.__voiceCapture)) lines.set(l.key, l);
    process.stdout.write(`run ${r + 1}: ${lines.size} lines\n`);
    await p.close();
  }
  // every ending text, every oasis variant, every stance line, spoken by the narrator
  const page = await b.newPage(); await page.goto(url); await page.waitForSelector('body[data-ready]');
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
  const fromMain = [...src.matchAll(/await N\(\w+ \? '([^']+)' : '([^']+)'\)/g)].flatMap(m => [m[1], m[2]]);
  const extra = await page.evaluate((fromMain) => {
    const out = []; const add = t => out.push({ key: VOICES.keyOf('narrator', t), who: 'narrator', text: t.replace(/[“”"]/g, '').replace(/…/g, '...').replace(/\s+/g, ' ').trim() });
    Object.values(STORY.ENDINGS).forEach(E => { (E.text || []).forEach(add); if (E.meaning) add(E.meaning); });
    Object.keys(STORY.GUESSES).forEach(g => STORY.oasisText(g).forEach(add));
    Object.values(STORY.STANCE_LINES).forEach(add);
    const addW = (who, t) => out.push({ key: VOICES.keyOf(who, t), who, text: t.replace(/[“”"]/g, '').replace(/…/g, '...').replace(/\s+/g, ' ').trim() });
    fromMain.forEach(add);
    ['You copy him step for step, like a machine.', 'You held your tongue.', 'Don’t laugh. Don’t laugh.', 'Where is he taking us?! Just ask him!'].forEach(t => addW('you', t));
    ['Psst… psst…', 'Hey… what did you guess?', 'Psst!', 'Your guess?'].forEach(t => addW('neighbour', t));
    MG.GROUPS.forEach(g => g.lines.forEach(t => addW('crowd', t)));
    Object.values(STORY.VAN).forEach(V => { V.text.forEach(add); add(V.meaning); addW('guide', V.text[1].match(/“(.*)”/)[1]); });
    ['Keep up!', 'Behind me!', 'Back in line!', 'Keep up! Nobody falls behind, and nobody walks ahead of me.', 'We will sit here to rest.',
      'Rest, and then sleep. At midnight we continue the march. Two hours later your cards will be collected. We reach our destination at sunrise.'].forEach(t => addW('guide', t));
    ['You kept your place the whole way. Your legs burn, but your will holds.', 'The line kept slipping away from you. How long can you keep this up?', 'Not perfect, but you are still in the line.'].forEach(t => addW('you', t));
    return out;
  }, fromMain);
  extra.forEach(l => lines.set(l.key, l));
  await b.close();
  const arr = [...lines.values()].filter(l => l.text && /[a-z]/i.test(l.text));
  fs.writeFileSync(OUT, JSON.stringify(arr, null, 1));
  const by = {}; arr.forEach(l => by[l.who] = (by[l.who] || 0) + 1);
  console.log('total', arr.length, by, 'chars', arr.reduce((a, l) => a + l.text.length, 0));
})();
