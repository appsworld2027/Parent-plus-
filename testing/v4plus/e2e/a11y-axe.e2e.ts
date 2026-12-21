// G+4 follow-up (lane a11y): a real-browser axe pass over the V4+ screens with the personalisedSpace flag ON (the
// component test tests/component/v4plus-g4-axe.test.tsx has no layout engine, so it could not check colour contrast or
// landmarks). Fictional coaches and a fictional backend stand-in only; no hosted service is called.
// Asserts: zero serious or critical axe violations (all WCAG A/AA tags plus best-practice, which carries the landmark and
// region rules, with colour-contrast ON), and a Tab-order sanity check (focus moves, stays visible, no positive tabindex).
// Moderate/minor findings are attached to the report, not asserted. Accepted findings, if any, are listed in ACCEPTED with a reason.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ANANYA, ARJUN, seedCoach, signIn } from './fixtures/coaches';

test.describe.configure({ timeout: 120_000 });
test.use({ viewport: { width: 390, height: 844 } });

// Accepted findings: `screen|ruleId` → reason. Keep empty unless a finding is genuinely not fixable here (and list it in G4-W5-GATE.md section 5).
const ACCEPTED: Record<string, string> = {};

async function audit(page: Page, screen: string, info: { attach: (n: string, o: { body: string; contentType: string }) => Promise<void> }) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze();
  const rows = await Promise.all(r.violations.map(async v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: v.nodes.slice(0, 3).map(n => n.target.join(' ')),
    // the label and visible text of the first nodes, so a finding can be read without re-running the page
    text: await Promise.all(v.nodes.slice(0, 3).map(n => page.locator(n.target.join(' ')).first().evaluate(e => `${e.getAttribute('aria-label')} ||| ${(e as HTMLElement).innerText}`).catch(() => '?'))) })));
  await info.attach(`axe--${screen}`, { body: JSON.stringify({ screen, passes: r.passes.length, violations: rows }, null, 2), contentType: 'application/json' });
  expect(r.passes.length, `${screen}: axe ran its rules`).toBeGreaterThan(10);
  expect(r.passes.some(p => p.id === 'color-contrast'), `${screen}: colour-contrast was evaluated`).toBe(true);
  const serious = rows.filter(v => (v.impact === 'serious' || v.impact === 'critical') && !ACCEPTED[`${screen}|${v.id}`]);
  expect(serious, `${screen}: serious or critical axe violations`).toEqual([]);
}

// Tab-order sanity: pressing Tab moves focus to a visible, in-page, named control; nothing uses a positive tabindex; no early trap.
async function tabOrder(page: Page, screen: string, presses = 8) {
  expect(await page.locator('[tabindex]:not([tabindex="0"]):not([tabindex^="-"])').count(), `${screen}: no positive tabindex`).toBe(0);
  const seen: string[] = [];
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  for (let i = 0; i < presses; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const b = el.getBoundingClientRect();
      return { key: `${el.tagName}|${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40) ?? ''}|${Math.round(b.top)}`, visible: b.width > 0 && b.height > 0, name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().length > 0 || el.tagName === 'INPUT' };
    });
    if (!f) break; // focus left the page content (end of the tab ring)
    expect(f.visible, `${screen}: focused control #${i + 1} is visible (${f.key})`).toBe(true);
    expect(f.name, `${screen}: focused control #${i + 1} has a name (${f.key})`).toBe(true);
    seen.push(f.key);
  }
  expect(seen.length, `${screen}: Tab reaches controls`).toBeGreaterThan(0);
  expect(new Set(seen).size, `${screen}: Tab moves forward, not stuck`).toBe(seen.length);
}

async function check(page: Page, screen: string, info: Parameters<typeof audit>[2]) {
  await page.waitForTimeout(400); // let web fonts and layout settle before contrast is measured
  await audit(page, screen, info);
  await tabOrder(page, screen);
}

async function today(page: Page) {
  await page.clock.install({ time: new Date('2026-12-14T06:30:00Z') }); // Monday 12:00 IST, as the visual-compare journeys
  await seedCoach(page, ANANYA);
  await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
}
const back = (page: Page) => page.getByRole('button', { name: 'Go back', exact: true }).click();

test('A11Y-01 Today with the personalised space', async ({ page }, info) => {
  await today(page);
  await check(page, 'today', info);
});

test('A11Y-02 persona settings (Personalize)', async ({ page }, info) => {
  await today(page);
  await page.getByRole('button', { name: 'Personalize', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit display name', exact: true })).toBeVisible({ timeout: 10_000 });
  await check(page, 'persona-settings', info);
});

test('A11Y-03 plan studio (drawing)', async ({ page }, info) => {
  await today(page);
  await page.getByText(/^Peek at your plan\b/).click();
  await expect(page.getByRole('heading', { name: 'Your suggested session', exact: true })).toBeVisible({ timeout: 10_000 });
  await check(page, 'plan-studio', info);
});

test('A11Y-03b plan studio gated path (gymnastics, no plan yet): a level-2 heading comes before the level-3 sections (G+4 F2)', async ({ page }, info) => {
  await page.clock.install({ time: new Date('2026-12-14T06:30:00Z') });
  await seedCoach(page, ARJUN); await signIn(page);
  await expect(page.getByText('YOUR CLASSES ARE READY', { exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByText(/^Peek at your plan\b/).click();
  await expect(page.getByRole('heading', { name: 'Specific exercises after two details', exact: true })).toBeVisible({ timeout: 10_000 });
  const levels = await page.locator('[role=heading]').evaluateAll(hs => hs.map(h => Number(h.getAttribute('aria-level'))));
  expect(levels.slice(0, 3), 'heading levels in reading order').toEqual([1, 2, 3]);
  await check(page, 'plan-studio-gated', info);
});

test('A11Y-04 roadmap studio', async ({ page }, info) => {
  await today(page);
  await page.getByText(/^Explore your next 4 weeks$/).click();
  await expect(page.getByText(/Your next four weeks/).first()).toBeVisible({ timeout: 10_000 });
  await check(page, 'roadmap-studio', info);
});

test('A11Y-05 coaching overview', async ({ page }, info) => {
  await today(page);
  await page.getByText('A little look at your coaching world', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your coaching at a glance', exact: true })).toBeVisible({ timeout: 10_000 });
  await check(page, 'coaching-overview', info);
});

test('A11Y-06 sharing studio (Made for you to share, published page)', async ({ page }, info) => {
  await seedCoach(page, ANANYA);
  // Registered after seedCoach, so it sees requests first: a published, shared fictional coach page.
  await page.addInitScript(() => {
    const inner = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (url.hostname.endsWith('.supabase.co') && url.pathname.endsWith('/rest/v1/rpc/get_my_coach_page')) {
        const published = { version: 1, activity: 'Fictional Drawing', about: 'Weekend drawing classes for young children, fictional and friendly.', age_group: '6 to 9', area: 'Sample Area', price_note: 'Sample 1500 per month' };
        return new Response(JSON.stringify({ eligible: true, status: 'shared', token: 'a'.repeat(64), shared_at: null, values: published, published, v2: {}, version: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return inner(input, init);
    };
  });
  await signIn(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and account', exact: true }).click();
  await page.getByRole('button', { name: 'Made for you to share', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Share a message', exact: true })).toBeVisible({ timeout: 15_000 });
  await check(page, 'sharing-studio', info);
});

test('A11Y-07 public page /c/<link>', async ({ page, context }, info) => {
  const TOKEN = 'e'.repeat(64);
  const guest = await context.newPage();
  await guest.addInitScript(({ token }) => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, location.origin);
      if (!url.hostname.endsWith('.supabase.co')) return original(input, init);
      const reply = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } });
      const rpc = /\/rest\/v1\/rpc\/([a-z0-9_]+)$/.exec(url.pathname)?.[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (rpc === 'public_coach_page_v2') return reply(body.p_ref === token ? { coach_name: 'Fictional Ananya', activity: 'Fictional Drawing', about: 'Weekend drawing classes for young children, fictional and friendly.', age_group: '6 to 9', area: 'Sample Area',
        price_note: 'Sample 1500 per month', experience: '', qualifications: '', philosophy: '', teaching_modes: [], programmes: [], contact_channels: [], photo_path: null, theme_key: null, pack: 'drawing', slug: null, timings: [] } : null);
      if (rpc === 'get_page_batches_by_ref') return reply([{ id: 'batch-5pm', name: 'Fictional 5 PM', seats: 'open' }, { id: 'batch-sat', name: 'Fictional Saturday', seats: 'full' }]);
      if (rpc === 'get_shared_coach_faq_by_ref') return reply({});
      if (rpc === 'record_page_event_by_ref') return reply(null);
      return original(input, init);
    };
  }, { token: TOKEN });
  await guest.goto(`/c/${TOKEN}`);
  await expect(guest.getByRole('heading', { name: 'Fictional Drawing', exact: true })).toBeVisible({ timeout: 20_000 });
  await check(guest, 'public-page', info);
  void page;
});
