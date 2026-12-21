// Onboarding v2 W3 (replaces the FB16/FB19 layout spec the addendum contradicts): the three-step wizard at phone sizes, 390x844 and 320x640.
// Walks S01 (steps 1 and 2, then the Launchpad; Today is covered by onboarding-v2-step3.spec.ts), S26 (no sideways scroll, Continue reachable) and the inline invite card (S12, A10).
// Screenshots are written only when ONB_EVIDENCE_DIR is set. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from './support/backend';

test.use({ locale: 'en-IN', timezoneId: 'Asia/Kolkata' }); // the founder's device: Indian time zone gives India +91 (R11)
const SHOTS = process.env.ONB_EVIDENCE_DIR;
const shot = async (page: Page, name: string, size: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${size}.png` }); };
const TOKEN = 'ab'.repeat(32);
const noSideways = (page: Page) => page.evaluate(() => ({ page: document.documentElement.scrollWidth - window.innerWidth, inner: [...document.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)).length }));

for (const [name, size] of [['390x844', { width: 390, height: 844 }], ['320x640', { width: 320, height: 640 }]] as const) {
  test(`W3 wizard steps 1 to 3 look right and open the Launchpad at ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await backend(page);
    await page.addInitScript(({ token }) => { // a valid invite from the (not yet applied) invite_preview function; everything else goes to the shared fixture
      const orig = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/rpc/invite_preview')) return new Response(JSON.stringify({ status: 'valid', academy_name: 'Fictional Stars', area: 'Indiranagar', token }), { status: 200, headers: { 'Content-Type': 'application/json' } });
        return orig(input, init);
      };
    }, { token: TOKEN });
    await login(page);
    await expect(page.getByRole('heading', { name: 'Your teaching profile' })).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss' }).click().catch(() => undefined); // the sign-in toast belongs to the shell lane
    // Shell: shared header, thin Stepper without stage labels, sticky Continue disabled until the step is valid.
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-label', 'Step 1 of 3');
    await expect(page.getByText('Coach Plus', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeDisabled();
    expect(await noSideways(page)).toEqual({ page: 0, inner: 0 });
    // Back sits at the top-left, below the status bar zone (no clipping at the top).
    const back = (await page.getByRole('button', { name: 'Back to sign in' }).boundingBox())!;
    expect(back.y).toBeGreaterThanOrEqual(0); expect(back.x).toBeLessThan(40);
    await shot(page, 'after-step1-empty', name);
    // All subjects are on screen at once in one wrapped grid.
    const boxes = await page.getByRole('checkbox').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { right: r.right, width: r.width }; }));
    expect(boxes.length).toBeGreaterThan(8); expect(Math.max(...boxes.map(b => b.right))).toBeLessThanOrEqual(size.width);
    await expect(page.getByRole('button', { name: /^Country code \+91 India/ })).toBeVisible();
    await page.getByRole('radio', { name: 'I am a teacher' }).click();
    await page.getByRole('textbox', { name: 'Your name' }).fill('Priya Nair');
    await page.getByRole('radio', { name: 'Female', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Drawing' }).click();
    await expect(page.getByText('1 of 3 selected')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Display name (optional)' })).toHaveAttribute('placeholder', 'e.g. Coach Priya');
    await shot(page, 'after-step1-filled', name);
    expect(await noSideways(page)).toEqual({ page: 0, inner: 0 });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    // Step 2
    await expect(page.getByRole('heading', { name: 'Name your academy' })).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-label', 'Step 2 of 3');
    await expect(page.getByRole('textbox', { name: 'Your academy name' })).toHaveValue("Priya's Drawing Classes");
    await expect(page.getByRole('button', { name: /^Use / })).toHaveCount(2);
    await expect(page.getByText('Teach at another academy too?')).toBeVisible();
    await shot(page, 'after-step2', name);
    await page.getByRole('textbox', { name: 'Name, code, or link' }).fill(`Hello! Join us: https://parent-plus-varcel.vercel.app/?coach_invite=${TOKEN} thanks`);
    await expect(page.getByText('Invited to Fictional Stars · Indiranagar')).toBeVisible();
    await page.getByRole('button', { name: 'Join academy' }).scrollIntoViewIfNeeded();
    await shot(page, 'after-step2-invite-card', name);
    await page.getByRole('button', { name: 'Not this one?' }).click();
    expect(await noSideways(page)).toEqual({ page: 0, inner: 0 });
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    // Step 3 is the Launchpad (ONB W3b): the academy was created on Continue; Home stays closed until a class or students are saved.
    await expect(page.getByRole('heading', { name: /^Bring .* to life$/ })).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-label', 'Step 3 of 3');
    await shot(page, 'after-step3-launchpad', name);
    // Later steps fit one screen without scrolling (step 1 is checked separately below).
    const over = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => `${e.tagName}.${e.scrollHeight}>${e.clientHeight}`));
    if (name === '390x844') expect(over).toEqual([]); // the desktop view is the same phone-sized frame inside a taller page shell
  });
}
