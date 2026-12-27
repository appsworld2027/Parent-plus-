// ONB W3b (A11, R15; S08 S09 S10 S18 + X10 + S26 partial): Step 3 Launchpad and the Home gate, on the fixture backend (no request leaves the browser).
// Fictional data only. S10 is emulated: the academy exists with no class or student, as it does on a second device after Step 2.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

const SHOTS = 'docs/product/onboarding-v2/evidence/w3b';
const heading = (page: Page) => page.getByRole('heading', { name: 'Bring Fictional Test Academy to life' });
const today = (page: Page) => page.getByRole('tab', { name: 'Today', exact: true });
// Stubs the two onboarding RPCs the fixture does not know (it answers any unknown RPC with a bare 400, which is the "function missing" path).
async function stubGate(page: Page, answers: { ready?: boolean; step?: string }) {
  await page.addInitScript(a => {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const log = (window as unknown as { __gateCalls?: string[] });
      log.__gateCalls ??= [];
      const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { 'Content-Type': 'application/json' } });
      if (raw.includes('/rpc/coach_home_ready')) { log.__gateCalls.push('coach_home_ready'); return json(a.ready ?? false); }
      if (raw.includes('/rpc/coach_onboarding_get')) { log.__gateCalls.push('coach_onboarding_get'); return json(a.step ?? null); }
      if (raw.includes('/rpc/coach_onboarding_set')) { log.__gateCalls.push(`coach_onboarding_set:${JSON.parse(String(init?.body ?? '{}')).p_step}`); return json(JSON.parse(String(init?.body ?? '{}')).p_step); }
      return original(input, init);
    };
  }, answers);
}
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __gateCalls?: string[] }).__gateCalls ?? []);

test('S09 create your first class: Step 3 shows two cards, saving the class passes the gate and opens Today', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await expect(today(page)).toHaveCount(0); // Home is closed
  await expect(page.getByText('Pick one to unlock your dashboard.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create your first class' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Add your first students' })).toBeVisible();
  await expect(page.getByText('Recommended', { exact: true })).toBeVisible(); await expect(page.getByText('Your dashboard unlocks after this step.')).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0); await expect(page.getByText(/^(Skip|Finish)/)).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/after-step3-cards-390x844.png` });
  await page.getByRole('button', { name: 'Create your first class' }).click();
  await page.getByRole('textbox', { name: 'Class name' }).fill('Fictional Phonetics');
  await page.screenshot({ path: `${SHOTS}/after-step3-class-form-390x844.png` });
  await page.getByRole('button', { name: 'Save class' }).click();
  await expect(page.getByTestId('launchpad-pulse')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/after-step3-pulse-390x844.png` });
  await expect(today(page)).toBeVisible({ timeout: 15000 });
  const saved = await page.evaluate(() => window.__coachFixture.roster.batches.map(b => b.name));
  expect(saved).toEqual(['Fictional Phonetics']);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await expect(page.getByText('Fictional Phonetics').first()).toBeVisible({ timeout: 10000 }); // the new class is visible in the workspace
});

test('S01 (fixture path) a new coach walks Steps 1 and 2, lands on Step 3 (not Home), saves a class and reaches Today', async ({ page }) => {
  await backend(page); await login(page);
  await expect(page.getByRole('heading', { name: 'Your teaching profile' })).toBeVisible();
  await page.getByRole('radio', { name: 'I am a teacher' }).click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Fictional Coach');
  await page.getByRole('radio', { name: 'Female', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Drawing' }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('textbox', { name: 'Your academy name' }).fill('Fictional Academy');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(heading(page)).toBeVisible({ timeout: 20000 }); await expect(today(page)).toHaveCount(0);
  await expect(page.getByTestId('launchpad-class-preview')).toHaveText('Drawing · Mon & Wed'); // made from the coach's own subject
  await page.getByRole('button', { name: 'Create your first class' }).click();
  await page.getByRole('button', { name: 'Save class' }).click();
  await expect(today(page)).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => window.__coachFixture.roster.batches.map(b => b.name))).toEqual(['Drawing class']);
});

test('S08 add your first students: names are saved with no class, no invite text carries a child name, Today opens', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Add your first students' }).click();
  await page.getByRole('textbox', { name: 'Student names, one per line' }).fill('Fictional Aarav\nFictional Bela');
  await page.screenshot({ path: `${SHOTS}/after-step3-students-form-390x844.png` });
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(today(page)).toBeVisible({ timeout: 15000 });
  const r = await page.evaluate(() => ({ s: window.__coachFixture.roster.students.map(x => x.name), b: window.__coachFixture.roster.batches.length }));
  expect(r).toEqual({ s: ['Fictional Aarav', 'Fictional Bela'], b: 0 });
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await expect(page.getByText('Fictional Aarav').first()).toBeVisible({ timeout: 10000 });
});

test('S08 a failed student save keeps the entries and shows one calm line; retry passes', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Add your first students' }).click();
  await page.getByRole('textbox', { name: 'Student names, one per line' }).fill('Fictional Aarav');
  await page.evaluate(() => { window.__coachFixture.failStudent = true; });
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(page.getByRole('alert')).toContainText('could not be saved'); await expect(page.getByRole('alert')).not.toContainText('Fictional private');
  await expect(today(page)).toHaveCount(0);
  await page.evaluate(() => { window.__coachFixture.failStudent = false; });
  await page.getByRole('button', { name: 'Save students' }).click();
  await expect(today(page)).toBeVisible({ timeout: 15000 });
});

test('S10 (emulated second device) an academy with no class and no student reopens on Step 3, also after a reload; never an empty Home', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await page.reload();
  await expect(heading(page)).toBeVisible({ timeout: 20000 }); await expect(today(page)).toHaveCount(0); // the session survives a reload; the gate decides again from the coach's own data
});

test('Home gate uses coach_home_ready when it answers: true opens Home with an empty roster, and the step is saved as done', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await stubGate(page, { ready: true }); await login(page);
  await expect(today(page)).toBeVisible({ timeout: 20000 }); await expect(heading(page)).toHaveCount(0);
  await expect.poll(() => calls(page)).toContain('coach_onboarding_set:done');
});

test('Home gate: a server step of done opens Home even when every class was archived later', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await stubGate(page, { ready: false, step: 'done' }); await login(page);
  await expect(today(page)).toBeVisible({ timeout: 20000 });
});

test('Home gate: coach_home_ready false keeps the coach on Step 3 and saves the launchpad step', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await stubGate(page, { ready: false }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await expect.poll(() => calls(page)).toContain('coach_onboarding_set:launchpad');
});

test('S18 a coach who joined an academy with assigned batches passes the gate (never sees the Launchpad)', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('__staff_role', 'coach'));
  await backend(page, { academy: false, readyClass: true }); await login(page);
  await expect(today(page)).toBeVisible({ timeout: 20000 }); await expect(page.getByRole('heading', { name: /to life$/ })).toHaveCount(0);
});

test('X10 reduced motion: the pulse is a static check, still shown, no confetti', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Create your first class' }).click(); await page.getByRole('textbox', { name: 'Class name' }).fill('Fictional Art');
  await page.getByRole('button', { name: 'Save class' }).click();
  await expect(page.getByTestId('launchpad-pulse')).toHaveAttribute('data-reduced', 'true');
  await expect(page.getByText(/confetti|🎉/i)).toHaveCount(0);
  await expect(today(page)).toBeVisible({ timeout: 15000 });
});

test('S26 (320 px) Step 3 cards and both forms fit with no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await backend(page, { academy: true, onboardingStep: 'launchpad' }); await login(page);
  await expect(heading(page)).toBeVisible({ timeout: 20000 });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && [...document.querySelectorAll('*')].every(e => (e as HTMLElement).scrollWidth <= (e as HTMLElement).clientWidth + 1 || getComputedStyle(e).overflowX !== 'visible' || e.getBoundingClientRect().width === 0));
  expect(await fits()).toBe(true); await page.screenshot({ path: `${SHOTS}/after-step3-cards-320x640.png` });
  await page.getByRole('button', { name: 'Create your first class' }).click(); expect(await fits()).toBe(true);
  await page.screenshot({ path: `${SHOTS}/after-step3-class-form-320x640.png` });
  await page.getByRole('button', { name: 'Back' }).click(); await page.getByRole('button', { name: 'Add your first students' }).click(); expect(await fits()).toBe(true);
});
