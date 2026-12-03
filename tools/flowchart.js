// Generates flowchart.svg, flowchart.png and flowchart.pdf from the game's own story data.
// Usage: node tools/flowchart.js
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const sandbox = { window: {} }; vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js/story.js'), 'utf8'), sandbox);
const FLOW = require(path.join(root, 'js/flowchart.js'));
const svg = FLOW.build(sandbox.window.STORY, { revealAll: true, theme: 'light', title: true });
fs.writeFileSync(path.join(root, 'flowchart.svg'), svg);
const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/).map(Number);
const html = `<!DOCTYPE html><html><head><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,700;1,500&family=Inter:wght@400;600&display=swap" rel="stylesheet">
<style>html,body{margin:0;background:#fbf6ec}svg{display:block;width:100%;height:auto}@page{size:A4;margin:8mm}@media print{svg{height:278mm;width:auto;margin:0 auto}}</style></head><body>${svg}</body></html>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await p.setContent(html, { waitUntil: 'networkidle' }).catch(() => {});
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(root, 'flowchart.png'), fullPage: true });
  await p.pdf({ path: path.join(root, 'flowchart.pdf'), format: 'A4', printBackground: true, pageRanges: '1', margin: { top: '8mm', bottom: '8mm', left: '8mm', right: '8mm' } });
  await b.close(); console.log('flowchart.svg, flowchart.png, flowchart.pdf written', w, h);
})();
