import { test, type Page } from '@playwright/test';
import { b, sql } from './real';
import { back, coach, forward, now, route, say, step, tab, words } from './rtd-kit';
// Every way in by taps; then the browser's Back is compared with the trail, and with V6's own Back button.
const M = 'Menu', PATHS: (string | RegExp)[][] = [
  [/Classes$/], [/Students$/], [/Feedback$/], ['Notifications'], [M],
  [/Classes$/, /^Open /], [/Classes$/, /^Open /, /^Plan/], [/Classes$/, /^Open /, /^Prepare/], [/Classes$/, /^Open /, /^Attendance/],
  [/Students$/, /Aarav/], [/Students$/, /Aarav/, /Share feedback for/], [/Students$/, /Aarav/, /Pause, move/], [/Students$/, /Aarav/, /Families connected/], [/Students$/, /Add students/],
  [/Your plan/], [/Build a character/], [/Quick note/], [/Mark attendance/],
  [M, /Your page/], [M, /Your page/, /Open as a parent/], [M, /Your page/, /Share it/], [M, /Your page/, /Correct what/], [M, /Enquiries/],
  [M, /Marketing kit/], [M, /Marketing kit/, /[Cc]ard/], [M, /Marketing kit/, /QR/], [M, /Marketing kit/, /WhatsApp/], [M, /Marketing kit/, /[Bb]rochure/], [M, /Marketing kit/, /[Pp]oster/],
  [M, /Growth/, /at a glance/], [M, /Growth/, /Smart schedule/], [M, /Growth/, /simulator/], [M, /Growth/, /expansion/], [M, /Growth/, /Marketing kit/],
  [M, /Fees/, /Open fee records/], [M, /Academy/, /Invite a coach/], [M, /Academy/, /Ananya Rao/], [M, /Settings/, /Notifications: /], [M, /Settings/, /Support: /], [M, /Settings/, /Privacy: /], [M, /Settings/, /Coach type/], [M, /Settings/, /Let coaches/],
];
const key = async (p: Page) => `${await route(p)}${await p.getByTestId('v6-sheet').count() ? '+sheet' : ''}#${(await words(p, 140)).replace(/coachplus.*☰ \| /, '').slice(0, 60)}`;
test('walk', async ({ page }) => {
  test.setTimeout(420_000); const c = await coach(page, 'walk'), size = { bad: 0, ok: 0 }; await page.context().addInitScript(() => { Object.defineProperty(window, 'open', { value: () => null }); Object.defineProperty(navigator, 'share', { value: undefined }); });
  const open = async () => { await page.goto('about:blank'); await page.goto('/'); await page.getByTestId('v6-today').waitFor(); await b(page, /Quick note/).waitFor(); await page.waitForTimeout(250); };
  for (const path of PATHS) for (const own of [false, true]) {
    const label = path.map(String).join(' > '); await open(); const trail = [await key(page)]; let failed = false;
    for (const x of path) { try { await (typeof x === 'string' ? b(page, x) : String(x).includes('$/') ? b(page, x).last() : b(page, x).first()).click({ timeout: 2500 }); } catch { failed = true; break; } await page.waitForTimeout(650); const k = await key(page); if (k !== trail.at(-1)) trail.push(k); }
    if (failed) { if (!own) say('NOT OPENED', label, trail.at(-1)!); break; }
    const seen: string[] = []; const want = trail.slice(0, -1).reverse(); let wrong = '';
    for (const w of want) { if (own) { try { const s = page.getByTestId('v6-sheet'); if (await s.count()) await page.keyboard.press('Escape'); else await b(page, 'Back').first().click({ timeout: 900 }); } catch { seen.push('no Back button'); break; } await page.waitForTimeout(450); } else await back(page, 450); if (!page.url().startsWith('http')) { wrong = 'LEFT THE APP'; break; } const k = await key(page); seen.push(k); if (k.split('#')[0] !== w.split('#')[0]) wrong = `wanted ${w}`; }
    if (wrong) size.bad++; else size.ok++; if (wrong || (!own && trail.length < path.length + 1)) say(own ? 'OWN' : 'BROWSER', label, '| trail', trail.map(t => t.split('#')[0]).join('>'), '| back', seen.join(' >> '), wrong);
    if (!own && !wrong && path.length > 1) { await forward(page, 350); const k = await key(page); if (k.split('#')[0] !== seen.at(-1)?.split('#')[0]) say('FORWARD', label, k); }
  }
  say('paths', PATHS.length, size); void c; void sql; void now; void step; void tab;
});
