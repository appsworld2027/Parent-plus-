// Q5 cross-cutting QA (QA-X5): accessibility, responsive fit, keyboard reach and
// page-load timing for Coach Plus and Parent main screens.
// Runs locally (fixture transport, `npx playwright test e2e/qa-hosted`) and hosted via
// qa/hosted/playwright.config.ts in qa-hosted-headless.yml (PLAYWRIGHT_BASE_URL).
// Findings are RECORDED, not asserted: a screen with axe violations does not fail the
// hosted gate. A test fails only when a screen cannot be reached (environment/product break).
// All data is fictional and served by the in-browser fixture transport: no backend writes.
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { backend, login } from '../support/backend';
import { parentBackend } from '../support/parentBackend';

const root = process.env.QA_SCREENSHOT_DIR ? path.dirname(process.env.QA_SCREENSHOT_DIR) : 'qa-results/cross-cutting';
const shots = process.env.QA_SCREENSHOT_DIR || path.join(root, 'screenshots');
const findingsDir = path.join(root, 'cross-cutting');
export const VIEWPORTS = [
  { name: '360x640', width: 360, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1280x800', width: 1280, height: 800 },
];

type Finding = { test_id: string; screen: string; viewport: string; url: string; loadMs: number;
  axe: { id: string; impact: string | null; nodes: number; help: string }[];
  overflowPx: number; unlabeledControls: number; smallTargets: number; };

async function audit(page: Page, info: TestInfo, testId: string, screen: string, viewport: string, loadMs: number) {
  await page.waitForTimeout(300);
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const layout = await page.evaluate(() => {
    const doc = document.documentElement;
    const controls = [...document.querySelectorAll('button,[role=button],[role=tab],a[href],input,textarea,select')] as HTMLElement[];
    const visible = controls.filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    const unlabeled = visible.filter(el => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || (el.textContent ?? '').trim() || (el as HTMLInputElement).labels?.length || el.getAttribute('placeholder') || el.getAttribute('title'))).length;
    const small = visible.filter(el => { const r = el.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).length;
    return { overflowPx: Math.max(0, doc.scrollWidth - doc.clientWidth), unlabeled, small };
  });
  const finding: Finding = { test_id: testId, screen, viewport, url: page.url().replace(/[?#].*$/, ''), loadMs,
    axe: axe.violations.map(v => ({ id: v.id, impact: v.impact ?? null, nodes: v.nodes.length, help: v.help })),
    overflowPx: layout.overflowPx, unlabeledControls: layout.unlabeled, smallTargets: layout.small };
  await fs.mkdir(findingsDir, { recursive: true });
  await fs.mkdir(shots, { recursive: true });
  const shot = path.join(shots, `${testId}--${viewport}.png`);
  await page.screenshot({ path: shot, fullPage: true, animations: 'disabled' });
  await fs.writeFile(path.join(findingsDir, `${testId}--${viewport}.json`), JSON.stringify(finding, null, 2));
  info.annotations.push({ type: 'qa-x5', description: `${screen} ${viewport} load=${loadMs}ms axe=${finding.axe.map(a => `${a.id}:${a.impact}x${a.nodes}`).join(',') || 'none'} overflow=${finding.overflowPx}px unlabeled=${finding.unlabeledControls} small=${finding.smallTargets}` });
}

type Screen = { id: string; name: string; reach: (page: Page) => Promise<void> };
const timed = async (page: Page, fn: () => Promise<void>) => { const t = Date.now(); await fn(); return Date.now() - t; };

async function coachHome(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 20000 });
}
async function coachTab(page: Page, tab: string) {
  await coachHome(page); await page.getByRole('tab', { name: tab, exact: true }).click();
}
async function parentHome(page: Page) {
  await parentBackend(page); await page.goto('/parent');
  await page.getByLabel('Email address', { exact: true }).fill('parent@example.test');
  await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent');
  await page.getByLabel('Family name', { exact: true }).fill('Fictional Family');
  await page.getByRole('button', { name: 'Create my family workspace', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click();
  await page.getByLabel('Child name', { exact: true }).fill('Fictional Family Ria');
  await page.getByRole('button', { name: 'Save child', exact: true }).click({ timeout: 15000 });
  await expect(page.getByRole('tab', { name: 'Parent Home', exact: true })).toBeVisible({ timeout: 20000 });
  await expect(page.getByRole('tab', { name: /Choose child/ }).first()).toBeVisible({ timeout: 15000 });
}

const SCREENS: Screen[] = [
  { id: 'QA-X5-C01', name: 'Coach sign-in', reach: async p => { await p.goto('/'); await expect(p.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 20000 }); } },
  { id: 'QA-X5-C02', name: 'Coach signup', reach: async p => { await p.goto('/coach/signup'); await expect(p.getByRole('textbox').first()).toBeVisible({ timeout: 20000 }); } },
  { id: 'QA-X5-C03', name: 'Coach Today', reach: coachHome },
  { id: 'QA-X5-C04', name: 'Coach Schedule', reach: p => coachTab(p, 'Schedule') },
  { id: 'QA-X5-C05', name: 'Coach Students', reach: p => coachTab(p, 'Students') },
  { id: 'QA-X5-C06', name: 'Coach Fees', reach: p => coachTab(p, 'Fees') },
  { id: 'QA-X5-C07', name: 'Coach Post', reach: p => coachTab(p, 'Post') },
  { id: 'QA-X5-P01', name: 'Parent sign-in', reach: async p => { await p.goto('/parent'); await expect(p.getByText('Welcome to Parent Plus', { exact: true })).toBeVisible({ timeout: 20000 }); } },
  { id: 'QA-X5-P02', name: 'Parent signup', reach: async p => { await p.goto('/parent/signup'); await expect(p.getByRole('textbox').first()).toBeVisible({ timeout: 20000 }); } },
  { id: 'QA-X5-P03', name: 'Parent Home', reach: parentHome },
  { id: 'QA-X5-P04', name: 'Parent Explore', reach: async p => { await parentHome(p); await p.getByRole('tab', { name: 'Parent Explore', exact: true }).click(); } },
];

for (const screen of SCREENS) {
  test(`${screen.id} ${screen.name}: axe, fit, timing at 4 sizes`, async ({ browser }, info) => {
    test.setTimeout(300000);
    let reached = 0;
    for (const vp of VIEWPORTS) {
      // Fresh context per size: fixture state must not leak between viewports.
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      try {
        const ms = await timed(page, () => screen.reach(page));
        await audit(page, info, screen.id, screen.name, vp.name, ms);
        reached++;
      } catch (error) {
        // A size where the journey cannot be completed is a finding (e.g. QA-DEF-502), not a gate failure.
        const reachError = String(error).split('\n')[0].slice(0, 300);
        await fs.mkdir(findingsDir, { recursive: true }); await fs.mkdir(shots, { recursive: true });
        await page.screenshot({ path: path.join(shots, `${screen.id}--${vp.name}-unreachable.png`) }).catch(() => undefined);
        await fs.writeFile(path.join(findingsDir, `${screen.id}--${vp.name}.json`), JSON.stringify({ test_id: screen.id, screen: screen.name, viewport: vp.name, reachError }, null, 2));
        info.annotations.push({ type: 'qa-x5-unreachable', description: `${screen.name} ${vp.name}: ${reachError}` });
      } finally { await context.close(); }
    }
    expect(reached, `${screen.name} must be reachable at one or more sizes`).toBeGreaterThan(0);
  });
}

test('QA-X5-K01 Coach sign-in is operable by keyboard alone', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible({ timeout: 20000 });
  const order: string[] = [];
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => { const el = document.activeElement as HTMLElement | null; return el ? `${el.tagName}:${el.getAttribute('aria-label') || (el.textContent ?? '').trim().slice(0, 30)}` : 'none'; }));
  }
  const focusVisible = await page.evaluate(() => { const el = document.activeElement as HTMLElement | null; if (!el) return false; const s = getComputedStyle(el); return s.outlineStyle !== 'none' || s.boxShadow !== 'none'; });
  info.annotations.push({ type: 'qa-x5', description: `tab order: ${order.join(' > ')} | focus ring on last: ${focusVisible}` });
  await fs.mkdir(findingsDir, { recursive: true });
  await fs.writeFile(path.join(findingsDir, 'QA-X5-K01.json'), JSON.stringify({ order, focusVisible }, null, 2));
  expect(order.some(o => /email/i.test(o)), 'Email field reachable by Tab').toBe(true);
});
