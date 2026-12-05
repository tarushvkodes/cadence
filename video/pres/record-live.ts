/**
 * Records the live-demo opening: the real Cadence app and the live Claude agent in a normal Chrome window on this Mac, with the
 * window filling the screen, driven by the real cursor. Run it with the app's dev server up on :5173.
 *
 *   npx tsx pres/record-live.ts            records public/pres/live.mov
 *   DRY=1 npx tsx pres/record-live.ts      runs the same steps headless, with no recording
 *
 */
import { execFileSync, spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { chromium, type Locator, type Page } from 'playwright';

const DRY = process.env.DRY === '1';
const OUT = new URL('../public/pres/live.mov', import.meta.url).pathname;
/** Demo data, but `live=1` sends the request to the real Claude agent through the local bridge (:8741). */
const URL_ = 'http://localhost:5173/?demo=plan-week&live=1#/today';
const WIN = { x: 0, y: 0, w: 1512, h: 982 };
/** screencapture ignores signals, so it records a fixed span long enough for a live turn. */
const SECONDS = 150;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const osa = (script: string) => execFileSync('osascript', ['-e', script], { encoding: 'utf8' }).trim();

/** Glides the real cursor to an element's centre, in screen points, then clicks it in the page. */
async function glide(page: Page, target: Locator, click = true) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error('target has no box');
  if (!DRY) {
    const o = await page.evaluate(() => ({ x: window.screenX, y: window.screenY + (window.outerHeight - window.innerHeight) }));
    const x = Math.round(o.x + box.x + box.width / 2);
    const y = Math.round(o.y + box.y + box.height / 2);
    execFileSync('cliclick', ['-e', '700', `m:${x},${y}`]);
    await sleep(350);
  }
  await target.hover();
  if (click) {
    await sleep(250);
    await target.click();
  }
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: DRY,
  ignoreDefaultArgs: ['--enable-automation'],
  args: [`--window-position=${WIN.x},${WIN.y}`, `--window-size=${WIN.w},${WIN.h}`, '--no-first-run', '--no-default-browser-check'],
});
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const { windowId } = await cdp.send('Browser.getWindowForTarget');
await cdp.send('Browser.setWindowBounds', { windowId, bounds: { left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h } });
await page.goto(URL_, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

let rec: ReturnType<typeof spawn> | null = null;
if (!DRY) {
  const pid = execFileSync('pgrep', ['-n', '-f', 'Google Chrome.app/Contents/MacOS/Google Chrome .*playwright'], { encoding: 'utf8' }).trim();
  osa(`tell application "System Events" to set frontmost of (first process whose unix id is ${pid}) to true`);
  execFileSync('cliclick', ['m:1300,700']);
  await sleep(900);
  rmSync(OUT, { force: true });
  rec = spawn('screencapture', ['-v', '-C', '-x', '-V', String(SECONDS), OUT], { stdio: 'ignore' });
  await sleep(1500);
}

const t0 = Date.now();
const mark = (what: string) => console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s ${what}`);
try {
  mark('today');
  await sleep(3200);
  await glide(page, page.locator('svg.dial').first(), false);
  await sleep(1600);
  await glide(page, page.locator('a.tab', { hasText: 'Guide' }));
  mark('guide');
  await sleep(1800);
  await glide(page, page.locator('.starter:has-text("Plan my week")'));
  mark('asked');
  await page.locator('.proposal-card').first().waitFor({ timeout: 135000 });
  mark('proposals');
  await sleep(1200);
  await page.locator('.proposal-card').first().evaluate((e) => e.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(2200);
  await glide(page, page.locator('.proposal-item >> nth=0').locator('button[aria-label^="Approve"]'));
  mark('approved 1');
  await sleep(1400);
  await glide(page, page.locator('.proposal-item >> nth=1').locator('button[aria-label^="Approve"]'));
  mark('approved 2');
  await sleep(3000);
  mark('end');
} finally {
  if (rec) await new Promise((r) => rec?.on('exit', r));
  await browser.close();
}
