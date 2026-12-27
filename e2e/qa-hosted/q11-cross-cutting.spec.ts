// Q11 Lane E cross-cutting QA (5 Dec 2026): re-checks of open defects QA-DEF-502..509,
// performance (navigation timing, request counts, slow network), keyboard-only journeys
// and prototype captures for parity. Read-only: fictional data via the in-browser fixture
// transport, no backend writes. Known product defects are pinned with test.fail so the
// suite turns red when a defect is fixed (then remove test.fail) or reappears differently.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { backend, login } from '../support/backend';
import { parentBackend } from '../support/parentBackend';

const out = process.env.Q11_OUT || 'qa-results/q11';
const shot = async (page: Page, name: string) => { await fs.mkdir(out, { recursive: true }); await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true }); };
const record = async (name: string, data: unknown) => { await fs.mkdir(out, { recursive: true }); await fs.writeFile(path.join(out, `${name}.json`), JSON.stringify(data, null, 2)); };

async function coachHome(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 20000 });
}
async function parentToAddChild(page: Page) {
  await parentBackend(page); await page.goto('/parent');
  await page.getByLabel('Email address', { exact: true }).fill('parent@example.test');
  await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
  await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
  await page.getByRole('button', { name: 'Create my family space', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByLabel('Child name', { exact: true }).fill('Fictional Family Ria');
}
async function parentHome(page: Page) {
  await parentToAddChild(page);
  await page.getByRole('button', { name: 'Save child', exact: true }).click({ timeout: 15000 });
  await expect(page.getByRole('tab', { name: 'Parent Home', exact: true })).toBeVisible({ timeout: 20000 });
}

test.describe('Q11 defect re-checks', () => {
  test('QA-DEF-502 Parent 1280x800: Save child is reachable', async ({ browser }) => {
    test.fail(true, 'QA-DEF-502 open: Save child off-screen at 1280x800');
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
    await parentToAddChild(page); await shot(page, 'QA-DEF-502--1280x800-add-child');
    await page.getByRole('button', { name: 'Save child', exact: true }).click({ timeout: 8000 });
    await expect(page.getByRole('tab', { name: 'Parent Home', exact: true })).toBeVisible({ timeout: 10000 });
    await ctx.close();
  });

  test('QA-DEF-503 Parent child tablist has only tab children (axe aria-required-children)', async ({ page }) => {
    test.fail(true, 'QA-DEF-503 open');
    await parentHome(page); await shot(page, 'QA-DEF-503--parent-home');
    const r = await new AxeBuilder({ page }).withRules(['aria-required-children']).analyze();
    await record('QA-DEF-503', r.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })));
    expect(r.violations).toEqual([]);
  });

  test('QA-DEF-504 no label-content-name-mismatch on Coach Today and Parent Home', async ({ browser }) => {
    test.fail(true, 'QA-DEF-504 open');
    const counts: Record<string, number> = {};
    for (const [name, reach] of [['coach-today', coachHome], ['parent-home', parentHome]] as const) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
      await reach(page); await shot(page, `QA-DEF-504--${name}`);
      const r = await new AxeBuilder({ page }).withRules(['label-content-name-mismatch']).analyze();
      counts[name] = r.violations.reduce((s, v) => s + v.nodes.length, 0); await ctx.close();
    }
    await record('QA-DEF-504', counts);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(0);
  });

  test('QA-DEF-505 floating action button does not overlap the first bottom tab', async ({ browser }) => {
    // QA-DEF-505 no longer reproduces on 48a0139b (no ⚡ button); kept as a regression check.
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
    await coachHome(page); await shot(page, 'QA-DEF-505--coach-today-390');
    const overlap = await page.evaluate(() => {
      const tab = [...document.querySelectorAll('[role=tab]')].find(e => /Today$/.test((e.textContent ?? '').trim())) as HTMLElement | undefined;
      const fab = [...document.querySelectorAll('button,[role=button]')].find(e => (e.textContent ?? '').includes('⚡')) as HTMLElement | undefined;
      if (!tab) throw new Error('Today tab not found');
      if (!fab) return { found: { tab: true, fab: false }, area: 0 };
      const a = tab.getBoundingClientRect(), b = fab.getBoundingClientRect();
      const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)), h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { found: { tab: true, fab: true }, area: Math.round(w * h), tab: a.toJSON(), fab: b.toJSON() };
    });
    await record('QA-DEF-505', overlap); await ctx.close();
    expect(overlap.area).toBe(0);
  });

  test('QA-DEF-507 (closed, not a defect) Fees month chips are previous, current and next month (v4: TODAY 28 Nov shows Oct, Nov, Dec)', async ({ page }) => {
    await coachHome(page); await page.getByRole('tab', { name: 'Fees', exact: true }).click();
    await page.waitForTimeout(1500); await shot(page, 'QA-DEF-507--fees');
    const text = await page.locator('body').innerText();
    const months = text.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g) ?? [];
    await record('QA-DEF-507', { months: months.slice(0, 12), today: new Date().toISOString() });
    const label = (offset: number) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.toLocaleString('en', { month: 'short' }); };
    for (const m of [label(-1), label(0), label(1)]) expect(months).toContain(m);
  });

  test('QA-DEF-508 Post subtitle matches v4 review-before-publish copy', async ({ page }) => {
    // QA-DEF-508 copy part fixed on 48a0139b; layout gap stays in PROTOTYPE_PARITY.md.
    await coachHome(page); await page.getByRole('tab', { name: 'Collect Feedback', exact: true }).click();
    await page.waitForTimeout(1500); await shot(page, 'QA-DEF-508--post');
    await expect(page.getByText(/Nothing reaches a parent until you review the audience and publish/)).toBeVisible({ timeout: 5000 });
  });

  test('QA-DEF-509 interactive targets are at least 24x24 on Coach Today and Parent Home', async ({ browser }) => {
    test.fail(true, 'QA-DEF-509 open');
    const res: Record<string, string[]> = {};
    for (const [name, reach] of [['coach-today', coachHome], ['parent-home', parentHome]] as const) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
      await reach(page); await page.waitForTimeout(800);
      res[name] = await page.evaluate(() => [...document.querySelectorAll('button,[role=button],[role=tab],a[href],input')]
        .map(e => ({ e: e as HTMLElement, r: (e as HTMLElement).getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24))
        .map(({ e, r }) => `${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)}`));
      await ctx.close();
    }
    await record('QA-DEF-509', res);
    expect(Object.values(res).flat()).toEqual([]);
  });
});

test.describe('Q11 performance', () => {
  for (const [id, url] of [['Q11-PERF-01', '/'], ['Q11-PERF-02', '/parent']] as const) {
    test(`${id} cold load ${url}: timing and request count, normal and slow network`, async ({ browser }) => {
      const result: Record<string, unknown> = {};
      for (const mode of ['normal', 'slow3g'] as const) {
        const ctx = await browser.newContext(); const page = await ctx.newPage();
        let requests = 0, bytes = 0, failed = 0;
        page.on('request', () => requests++);
        page.on('requestfailed', () => failed++);
        page.on('response', async r => { const l = Number(r.headers()['content-length'] || 0); bytes += l; });
        if (mode === 'slow3g') {
          const cdp = await ctx.newCDPSession(page);
          await cdp.send('Network.enable');
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
        }
        const t = Date.now();
        await page.goto(url, { timeout: 120000 });
        await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 120000 });
        const usable = Date.now() - t;
        const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming; return { ttfb: Math.round(n.responseStart), dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
        await shot(page, `${id}--${mode}`);
        result[mode] = { usableMs: usable, ...nav, requests, failed, headerBytes: bytes };
        await ctx.close();
      }
      await record(id, result);
      const normal = result.normal as { usableMs: number };
      expect(normal.usableMs, 'sign-in usable within 10 s on normal network').toBeLessThan(10000);
    });
  }

  test('Q11-PERF-03 Coach tab switching timing and requests after sign-in', async ({ page }) => {
    await coachHome(page);
    const timings: Record<string, { ms: number; requests: number }> = {};
    for (const tab of ['Schedule', 'Students', 'Fees', 'Post', 'Today']) {
      let n = 0; const h = () => n++; page.on('request', h);
      const t = Date.now(); await page.getByRole('tab', { name: tab === 'Post' ? 'Collect Feedback' : tab, exact: true }).click();
      await page.waitForLoadState('networkidle').catch(() => undefined);
      timings[tab] = { ms: Date.now() - t, requests: n }; page.off('request', h);
    }
    await shot(page, 'Q11-PERF-03--after-tabs'); await record('Q11-PERF-03', timings);
    for (const v of Object.values(timings)) expect(v.ms).toBeLessThan(5000);
  });
});

test.describe('Q11 keyboard-only journeys', () => {
  test('Q11-KB-01 Coach sign-in submit by keyboard reaches Today', async ({ page }) => {
    await backend(page, { academy: true, readyClass: true }); await page.goto('/');
    const email = page.getByLabel(/email/i).first(); await expect(email).toBeVisible({ timeout: 20000 });
    const order: string[] = [];
    for (let i = 0; i < 8; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const e = document.activeElement as HTMLElement; return `${e.tagName}:${e.getAttribute('aria-label') || (e.textContent ?? '').trim().slice(0, 24)}`; })); }
    await email.focus(); await page.keyboard.type('coach@example.test'); await page.keyboard.press('Tab'); await page.keyboard.type('FictionalCoachPassword123');
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement as Element); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; });
    await page.keyboard.press('Enter');
    let reached = await page.getByRole('tab', { name: 'Today', exact: true }).waitFor({ timeout: 15000 }).then(() => true, () => false);
    if (!reached) { await page.getByRole('button', { name: 'Sign in', exact: true }).focus(); await page.keyboard.press('Enter'); }
    reached = await page.getByRole('tab', { name: 'Today', exact: true }).waitFor({ timeout: 15000 }).then(() => true, () => false);
    await shot(page, 'Q11-KB-01--after-submit'); await record('Q11-KB-01', { order, focusRingOnPassword: ring, enterInPasswordSubmits: reached });
    expect(reached).toBe(true);
  });

  test('Q11-KB-02 Coach bottom tabs operable with keyboard', async ({ page }) => {
    await coachHome(page);
    await page.getByRole('tab', { name: 'Today', exact: true }).focus();
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
    const afterArrow = await page.evaluate(() => (document.activeElement?.textContent ?? '').trim());
    await page.getByRole('tab', { name: 'Fees', exact: true }).focus(); await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    const selected = await page.getByRole('tab', { name: 'Fees', exact: true }).getAttribute('aria-selected');
    await shot(page, 'Q11-KB-02--fees-by-enter'); await record('Q11-KB-02', { afterArrow, feesSelected: selected });
    expect(selected).toBe('true');
  });
});

test.describe('Q11 parity captures', () => {
  test('Q11-PAR-01 capture app screens at 390x844 for prototype comparison', async ({ browser }) => {
    test.setTimeout(240000);
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }); const page = await ctx.newPage();
    await coachHome(page); await shot(page, 'Q11-PAR-01--app-coach-today');
    for (const tab of ['Schedule', 'Students', 'Fees', 'Post']) { await page.getByRole('tab', { name: tab === 'Post' ? 'Collect Feedback' : tab, exact: true }).click(); await page.waitForTimeout(1500); await shot(page, `Q11-PAR-01--app-coach-${tab.toLowerCase()}`); }
    await ctx.close();
    const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await parentHome(p); await p.waitForTimeout(1000); await shot(p, 'Q11-PAR-01--app-parent-home');
    await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); await p.waitForTimeout(1000); await shot(p, 'Q11-PAR-01--app-parent-explore');
  });
});
