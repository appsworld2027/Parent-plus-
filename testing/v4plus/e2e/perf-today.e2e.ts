// V4+ G+4 follow-up (lane P204): paint and interaction time of the personalised Today in real Chromium, flag on.
// G4-W5-GATE.md section 5 said "Today was timed only in engine time (not paint time)". This spec measures what a coach feels:
//   todayMs   = sign-in click -> the hero and the next-class card are painted (two animation frames after they appear in the DOM),
//               so it includes auth, the academy read, roster + schedule + persona reads, buildContext, composeFeed and React paint.
//   dismissMs = tap "Not now" on a card -> the card is gone and painted (an interaction on a loaded Today).
//   overviewMs= tap the glance card -> "Your coaching at a glance" painted (the big-roster screen).
//   longTaskMs= total main-thread blocking (PerformanceObserver "longtask", > 50 ms) in the todayMs window; maxTaskMs = the longest one.
// Profiles (CDP): native (no throttle); low-end = 4x CPU slowdown + slow 4G (1.6 Mbit/s, 150 ms RTT); lowest = 6x + slow 4G.
// The fictional backend is answered in the page, so the network profile only affects what is fetched over HTTP (the lazy pack chunks).
// Budgets and the x2 CI margin: BUDGET_MS below (same margin rule as tests/v4plus/perf-budget.test.ts).
// Runs ONLY against the production export (PERF_DIST set, see playwright.perf.config.ts): dev-mode React is ~2x slower and would fail the budgets.
// Measured numbers are printed ("[perf-today] ...") and written to the file named by PERF_OUT (optional) for the gate doc.
// Fictional data only. Run: see playwright.perf.config.ts (build the export, set PERF_DIST).
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { ANANYA, seedCoach, signIn } from './fixtures/coaches';

test.describe.configure({ timeout: 180_000, });
test.use({ viewport: { width: 412, height: 915 } });
test.skip(!process.env.PERF_DIST, 'production-export perf run: set PERF_DIST (see playwright.perf.config.ts)');

export const G4_ASK_MS = 300; // the G+4 ask: Today < 300 ms (asserted as-is on the small, native case)
export const CI_MARGIN = 2;
type Profile = { name: string; cpu: number; net: boolean };
const PROFILES: Profile[] = [{ name: 'native', cpu: 1, net: false }, { name: 'low-end 4x + slow 4G', cpu: 4, net: true }, { name: 'lowest 6x + slow 4G', cpu: 6, net: true }];
// Budgets (sign-in click -> Today painted), set from the 16 Dec measured runs on the production web export (G4-W5-GATE.md section 5, "Paint time")
// with ~10% headroom. The assertion is budget x CI_MARGIN, so a 2x regression fails and CI runner noise does not. They are regression guards,
// NOT a claim that the G+4 ask is met: at 4x CPU the small case measures ~0.7-1.0 s (see the gate doc).
const BUDGET_MS: Record<'small' | 'large', number[]> = { small: [250, 1000, 1700], large: [450, 1900, 2700] };
const budgetFor = (p: Profile, size: 'small' | 'large') => BUDGET_MS[size][PROFILES.indexOf(p)];
const LIMIT = (p: Profile, size: 'small' | 'large') => budgetFor(p, size) * CI_MARGIN;

type Size = 'small' | 'large';
const NAMES = ['Watercolour', 'Sketching', 'Drawing', 'Jolly Phonics', 'Tumble Tots Gym', 'Chess Minis', 'Story Circle', 'Karate Kids', 'Bharatanatyam Basics', 'Clay Club'];

// Registered BEFORE seedCoach, which keeps whatever is already in sessionStorage. Fictional names only.
async function seedLarge(page: Page, o: { students: number; batches: number; saved: number; feedback: number; allPast?: boolean; sessions: number }) {
  await page.addInitScript(({ o, names }) => {
    if (sessionStorage.getItem('__fictional_roster')) return;
    const uuid = (p: number, n: number) => `00000000-0000-0000-${String(p).padStart(4, '0')}-${String(n).padStart(12, '0')}`;
    const batches = Array.from({ length: o.batches }, (_, i) => ({ id: uuid(1, i + 1), name: `Fictional ${names[i % names.length]} ${i + 1}`, room: `Fictional Room ${i % 6}`, monthly_fee_paise: 150000, archived_at: null }));
    const students = Array.from({ length: o.students }, (_, i) => ({ id: uuid(2, i + 1), name: `Fictional Learner ${String.fromCharCode(65 + (i % 26))}${i}`, age_years: 4 + (i % 9), archived_at: null }));
    const contacts = students.map((s, i) => ({ student_id: s.id, name: `Fictional Guardian ${i}`, email: null, phone: null }));
    const enrolments = students.flatMap((s, i) => [0, 1].map(k => ({ id: uuid(3, i * 2 + k + 1), student_id: s.id, batch_id: batches[(i * 7 + k * 13) % batches.length].id, starts_on: '2026-01-01', ends_on: null })));
    sessionStorage.setItem('__fictional_roster', JSON.stringify({ students, contacts, batches, enrolments }));
    // The server caps the schedule read at 500 rows (loadScheduleOverview .range(0, 499)); seed exactly the window it would return.
    const istDate = (ms: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
    const classes: unknown[] = [];
    const perDay = Math.ceil(500 / (o.allPast ? 30 : 61)); // spread evenly over the 61-day window so both past and upcoming classes exist
    for (let d = -30; d <= (o.allPast ? -1 : 30); d++) {
      const date = istDate(Date.now() + d * 86_400_000);
      for (let k = 0; k < perDay && classes.length < o.sessions; k++) {
        const i = (classes.length * 7) % batches.length, b = batches[i];
        const start = Date.parse(`${date}T${String(7 + ((i + k) % 13)).padStart(2, '0')}:${k % 2 ? '30' : '00'}:00+05:30`);
        classes.push({ id: uuid(5, classes.length + 1), batch_id: b.id, starts_at: new Date(start).toISOString(), ends_at: new Date(start + 3_600_000).toISOString(), room: b.room, status: 'scheduled', attendance_revision: 0 });
      }
    }
    sessionStorage.setItem('__fictional_classes', JSON.stringify({ classes, attendance: {} }));
    const obs = Array.from({ length: o.feedback }, (_, i) => ({ id: uuid(6, i + 1), academy_id: 'academy-test', batch_id: batches[i % batches.length].id, session_id: null, note: `Fictional note ${i}: steady lines and calm loops today.`,
      status: 'recorded', audience: 'student', revision: 1, author_id: '00000000-0000-0000-0000-000000000001', created_at: new Date(Date.now() - i * 3_600_000).toISOString(), updated_at: new Date(Date.now() - i * 3_600_000).toISOString(), recorded_at: new Date(Date.now() - i * 3_600_000).toISOString() }));
    const recipients: Record<string, string[]> = {};
    obs.forEach((x, i) => { recipients[x.id] = [students[i % students.length].id]; });
    sessionStorage.setItem('__fictional_observations', JSON.stringify({ observations: obs, recipients, versions: {} }));
    // "Saved ideas": a long Try This history in the persona prefs-adjacent store is not read by Today; keep the count so the gate doc can name it.
    sessionStorage.setItem('__perf_saved_items', String(o.saved));
  }, { o, names: NAMES });
}

async function throttle(cdp: CDPSession, p: Profile) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: p.cpu });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', p.net
    ? { offline: false, latency: 150, downloadThroughput: Math.round((1.6 * 1024 * 1024) / 8), uploadThroughput: Math.round((750 * 1024) / 8) }
    : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
}

// In the page: start a clock, watch for `selector text`, resolve with the time two animation frames after it appears (= painted).
const WATCH = `(({ texts, gone }) => {
  window.__perf = { t0: performance.now(), tasks: [], done: null };
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.tasks.push(e.duration); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const has = () => gone ? !document.body.textContent.includes(texts[0]) : texts.every(t => document.body.textContent.includes(t));
  const check = () => { if (window.__perf.done !== null) return; if (has()) requestAnimationFrame(() => requestAnimationFrame(() => { if (window.__perf.done === null) window.__perf.done = performance.now(); })); };
  check(); const iv = setInterval(() => { check(); if (window.__perf.done !== null) clearInterval(iv); }, 25); // polled: reading body text on every DOM mutation cost ~180 ms at 4x CPU and skewed the result
})`;
async function arm(page: Page, texts: string[], gone = false) { await page.evaluate(`${WATCH}(${JSON.stringify({ texts, gone })})`); }
async function finish(page: Page) {
  await page.waitForFunction(() => (window as unknown as { __perf: { done: number | null } }).__perf?.done !== null, null, { timeout: 60_000 });
  return page.evaluate(() => { const p = (window as unknown as { __perf: { t0: number; done: number; tasks: number[] } }).__perf; const mk = (n: string) => { const m = performance.getEntriesByName(n, 'mark').pop(); return m ? Math.round(m.startTime - p.t0) : -1; };
    return { bootMs: mk('v4plus:today-load-start'), readsMs: mk('v4plus:today-roster-sessions'), personaMs: mk('v4plus:today-persona'), packsMs: mk('v4plus:today-packs'), dataMs: mk('v4plus:today-data-ready'), ms: Math.round(p.done - p.t0), longTaskMs: Math.round(p.tasks.reduce((a, b) => a + b, 0)), maxTaskMs: Math.round(Math.max(0, ...p.tasks)) }; });
}

type Row = { size: Size; profile: string; bootMs: number; readsMs: number; personaMs: number; packsMs: number; dataMs: number; todayMs: number; longTaskMs: number; maxTaskMs: number; dismissMs: number; overviewMs: number };
const rows: Row[] = [];

async function measure(page: Page, size: Size, p: Profile): Promise<Row> {
  page.on('pageerror', e => console.log(`[perf-today] pageerror ${e.message.slice(0, 200)}`));
  page.on('crash', () => console.log('[perf-today] renderer crashed'));
  if (size === 'large') await seedLarge(page, { students: Number(process.env.PERF_STUDENTS ?? 300), batches: Number(process.env.PERF_BATCHES ?? 60), saved: 500, feedback: Number(process.env.PERF_FEEDBACK ?? 500), allPast: !!process.env.PERF_ALL_PAST, sessions: Number(process.env.PERF_SESSIONS ?? 500) });
  await seedCoach(page, ANANYA, size === 'large' ? { fromDay: -30 } : {});
  await page.goto('/');
  await expect(page.getByRole('textbox', { name: 'Email address' })).toBeVisible({ timeout: 60_000 });
  const cdp = await page.context().newCDPSession(page);
  await throttle(cdp, p);
  await page.getByRole('textbox', { name: 'Email address' }).fill('coach@example.test');
  await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await arm(page, [process.env.PERF_ALL_PAST ? 'My week' : 'Your next class']);
  const profile = !!process.env.PERF_PROFILE;
  if (profile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  const today = await finish(page);
  if (profile) writeFileSync(`${process.env.PERF_PROFILE}-${size}-${p.cpu}.cpuprofile`, JSON.stringify((await cdp.send('Profiler.stop')).profile));

  // Dismiss: "Not now" on the roadmap teaser (or the first card that has it).
  await expect(page.getByText('Not now', { exact: true }).first()).toBeVisible();
  const card = page.getByText(/^A month of .+ awaits$/).first();
  const title = (await card.textContent()) ?? '';
  await arm(page, [title], true);
  await page.locator('div').filter({ has: card }).filter({ has: page.getByText('Not now', { exact: true }) }).last().getByText('Not now', { exact: true }).click();
  const dismiss = await finish(page);

  // Overview: tap the glance card; the big-roster screen paints.
  await arm(page, ['Your coaching at a glance']);
  await page.getByRole('button', { name: 'A little look at your coaching world', exact: true }).click();
  const overview = await finish(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const row = { size, profile: p.name, bootMs: today.bootMs, readsMs: today.readsMs, personaMs: today.personaMs, packsMs: today.packsMs, dataMs: today.dataMs, todayMs: today.ms, longTaskMs: today.longTaskMs, maxTaskMs: today.maxTaskMs, dismissMs: dismiss.ms, overviewMs: overview.ms };
  console.log(`[perf-today] ${size} · ${p.name}: today ${row.todayMs} ms [Today load starts ${row.bootMs}, roster+schedule read ${row.readsMs}, persona ${row.personaMs}, packs ${row.packsMs}, data ready ${row.dataMs}] (long tasks ${row.longTaskMs} ms, longest ${row.maxTaskMs} ms), dismiss ${row.dismissMs} ms, overview ${row.overviewMs} ms; budget ${budgetFor(p, size)} ms, limit ${LIMIT(p, size)} ms`);
  return row;
}

for (const size of ['small', 'large'] as Size[]) {
  for (const p of PROFILES) {
    test(`PERF-TODAY ${size} data · ${p.name}: Today paints within budget x${CI_MARGIN}; card dismiss and overview open stay interactive`, async ({ page }) => {
      const row = await measure(page, size, p);
      rows.push(row);
      expect(row.todayMs, 'sign-in to Today painted').toBeLessThan(LIMIT(p, size));
      expect(row.dismissMs, 'tap Not now to the card gone').toBeLessThan(LIMIT(p, size) / 2);
      expect(row.overviewMs, 'tap glance to the overview painted').toBeLessThan(LIMIT(p, size));
      if (size === 'small' && p.cpu === 1) expect(row.todayMs, 'G+4 ask: Today under 300 ms (native, small)').toBeLessThan(G4_ASK_MS);
    });
  }
}

test.afterAll(() => {
  if (!rows.length) return;
  if (process.env.PERF_OUT) writeFileSync(process.env.PERF_OUT, JSON.stringify({ at: new Date().toISOString(), margin: CI_MARGIN, budgets: BUDGET_MS, rows }, null, 2));
});
