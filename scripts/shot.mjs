// Screenshot a page with the installed Google Chrome, and print what the page logged.
//   node scripts/shot.mjs <url> <out.png> [width] [height] [--full] [--click=<selector>]... [--select=<selector>=<value>]...
// Exits 1 if the page threw or logged an error.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith('--'));
const [url, out, width = '1280', height = '900'] = args.filter((a) => !a.startsWith('--'));
if (!url || !out) {
  console.error('usage: node scripts/shot.mjs <url> <out.png> [width] [height] [--full] [--click=sel] [--select=sel=value]');
  process.exit(2);
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
  else if (m.type() === 'warning') console.log(`[warn] ${m.text()}`);
});
page.on('response', (r) => {
  if (r.status() >= 400) console.error(`[http ${r.status()}] ${r.url()}`);
});
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url, { waitUntil: 'load' });
await page.waitForTimeout(600);
for (const f of flags) {
  if (f.startsWith('--click=')) await page.click(f.slice(8));
  if (f.startsWith('--select=')) {
    const [sel, value] = f.slice(9).split(/=(.*)/s);
    await page.selectOption(sel, value);
  }
  if (f.startsWith('--click=') || f.startsWith('--select=')) await page.waitForTimeout(400);
}
await page.screenshot({ path: out, fullPage: flags.includes('--full') });
await browser.close();
for (const e of errors) console.error(`[page error] ${e}`);
process.exit(errors.length > 0 ? 1 : 0);
