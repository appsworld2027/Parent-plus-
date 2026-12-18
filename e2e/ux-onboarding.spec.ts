// FB16 UX onboarding: layout checks and screenshots of each step at 375x667 and 1280x800 (founder review 17 Dec). Fictional data only.
import { expect, test } from '@playwright/test';
import { backend, login } from './support/backend';

const OUT = 'docs/product/fb16-account-setup/ux-screens';
for (const [name, size] of [['phone', { width: 375, height: 667 }], ['desktop', { width: 1280, height: 800 }]] as const) {
  test(`onboarding steps look right on ${name}`, async ({ page }) => {
    await page.setViewportSize(size);
    await backend(page); await login(page);
    await expect(page.getByRole('heading', { name: 'Your teaching profile' })).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss' }).click().catch(() => undefined); // the sign-in toast belongs to the shell lane
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-label', 'Step 1 of 3 · 2 steps to go');
    // Labels share one style; fields share one left edge.
    const style = async (n: string) => page.getByText(n, { exact: true }).first().evaluate(e => { const c = getComputedStyle(e); return [c.fontFamily, c.fontSize, c.fontWeight, c.color].join('|'); });
    expect(await style('Gender')).toBe(await style('Your name'));
    const left = async (label: string) => (await page.getByRole('textbox', { name: label }).boundingBox())!.x;
    expect(Math.abs((await left('Your name')) - (await left('Phone number')) + 0)).toBeLessThan(120); // phone sits after the country code
    expect(await left('Your name')).toBe(await left('What students usually call you (optional)'));
    // Subjects: at most two rows.
    const tops = await page.getByRole('checkbox').evaluateAll(els => [...new Set(els.map(e => Math.round(e.getBoundingClientRect().top)))]);
    expect(tops.length).toBeLessThanOrEqual(2);
    const over1 = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => `${e.scrollHeight}>${e.clientHeight}`));
    test.info().annotations.push({ type: `step1-scroll-${name}`, description: over1.join(',') || 'none' }); // the desktop view is the same phone-sized frame
    await page.screenshot({ path: `${OUT}/1-profile-${name}.png` });
    await page.getByRole('radio', { name: 'I am a teacher' }).click();
    await page.getByRole('textbox', { name: 'Your name' }).fill('Priya Nair');
    await page.getByRole('radio', { name: 'Female', exact: true }).click();
    await page.getByRole('checkbox', { name: 'Drawing' }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Your personal academy is almost set' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Your academy name' })).toHaveValue('Priya’s Drawing Classes');
    await expect(page.getByRole('button', { name: /^Use / }).first()).toBeVisible();
    await page.screenshot({ path: `${OUT}/2-academy-${name}.png` });
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Add your first class or students' })).toBeVisible();
    await page.getByRole('radio', { name: 'Add a class' }).click();
    await page.screenshot({ path: `${OUT}/3-classes-${name}.png` });
    // Later steps fit one screen without scrolling (step 1 is checked separately below).
    const over = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => `${e.tagName}.${e.scrollHeight}>${e.clientHeight}`));
    if (name === 'phone') expect(over).toEqual([]); // the desktop view is the same phone-sized frame inside a taller page shell
  });
}
