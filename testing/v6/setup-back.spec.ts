// QA-DEF-13335: Back on the first setup step must not sign a new coach out and drop what they typed without asking.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function newCoach(page: Page) {
  await backend(page, { academy: false });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
}

test('Back on Your profile asks first; staying keeps what was typed; signing out is a choice', async ({ page }) => {
  await newCoach(page);
  await page.getByLabel('Name', { exact: true }).fill('Fictional Asha');
  await button(page, 'Back').click();
  await expect(page.getByText('Sign out?', { exact: true })).toBeVisible();
  await button(page, 'Keep setting up').click();
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Fictional Asha');
  await button(page, 'Back').click(); await button(page, 'Sign out').click();
  await expect(page.getByTestId('v6-profile')).toHaveCount(0);
});

// QA-DEF-13334: setup opened the app at step 3, so nothing is behind it. Back shows step 2 again, where the name just typed can be put right.
test('Back on step 3 shows the academy name again; a change is saved and step 3 comes back', async ({ page }) => {
  await backend(page, { academy: true, onboardingStep: 'launchpad' });
  await page.addInitScript(() => {
    const next = window.fetch.bind(window); (window as any).__renamed = [];
    window.fetch = async (input: any, init: any) => {
      const url = String(input?.url ?? input);
      if (url.includes('/rest/v1/academies') && init?.method === 'PATCH' && (window as any).__refuse) return new Response('{"code":"P0001","message":"Fictional refusal"}', { status: 400, headers: { 'Content-Type': 'application/json' } });
      if (url.includes('/rest/v1/academies') && init?.method === 'PATCH') { (window as any).__renamed.push(JSON.parse(String(init.body))); await new Promise(r => setTimeout(r, (window as any).__slow ?? 0)); return new Response(null, { status: 204 }); }
      // The coach's own rows, which the usual fake does not hold.
      const own = url.match(/\/rest\/v1\/(profiles|coach_profile)(\?|$)/);
      if (own && (init?.method ?? 'GET') === 'GET') {
        const row = own[1] === 'profiles' ? { display_name: 'Ananya' } : { gender: 'F', expertise: ['drawing'] };
        return new Response(JSON.stringify(String(new Headers(init?.headers).get('accept')).includes('vnd.pgrst.object') ? row : [row]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return next(input, init);
    };
  });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  const stepThree = page.getByRole('button', { name: 'I’ll add this later', exact: true }); await expect(stepThree).toBeVisible();
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  const name = page.getByLabel('Academy name', { exact: true }); await expect(name).not.toHaveValue('');
  // Step 1 is behind step 2, never step 3 again (QA-DEF-13564).
  await button(page, 'Back').click(); await expect(page.getByTestId('v6-profile')).toBeVisible(); await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya');
  await button(page, 'Back').click(); await expect(page.getByText('Sign out?', { exact: true })).toBeVisible(); await button(page, 'Keep setting up').click();
  await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await page.goBack(); await expect(page.getByTestId('v6-profile')).toBeVisible();
  await button(page, 'Continue').click(); await button(page, 'Continue').click(); await expect(stepThree).toBeVisible();
  // Typed words are asked about before step 2 replaces this screen (QA-DEF-13369), and can be kept.
  await page.getByRole('button', { name: '⌨ Text', exact: true }).click(); const typed = page.getByLabel('Your schedule', { exact: true }); await typed.fill('Mon 4pm Clay');
  const ask = page.getByText('Leave without saving?', { exact: true });
  await button(page, 'Back').click(); await expect(ask).toBeVisible(); await button(page, 'Keep editing').click(); await expect(typed).toHaveValue('Mon 4pm Clay');
  await button(page, 'Back').click(); await button(page, 'Leave').click(); await name.fill('Fictional Sunrise Arts'); await button(page, 'Continue').click();
  await expect(stepThree).toBeVisible();
  expect(await page.evaluate(() => (window as any).__renamed)).toEqual([{ name: 'Fictional Sunrise Arts' }]);
  // Refused, then saved: nothing on step 3 still says that it was not saved (QA-DEF-13744).
  const notSaved = page.getByText('That did not save. Please try again', { exact: true });
  await page.evaluate(() => { (window as any).__refuse = true; }); await button(page, 'Back').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await name.fill('Fictional Refused'); await button(page, 'Continue').click(); await expect(notSaved).toBeVisible();
  await page.evaluate(() => { (window as any).__refuse = false; }); await button(page, 'Continue').click(); await expect(stepThree).toBeVisible(); await expect(notSaved).toHaveCount(0);
  // Back while the new name is still being saved: it is saved, and then step 2 comes.
  for (const wait of [50, 400]) {
    await page.evaluate(() => { (window as any).__slow = 700; }); await button(page, 'Back').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await name.fill(`Fictional Slow ${wait}`); await button(page, 'Continue').click(); await page.waitForTimeout(wait);
    await page.evaluate(() => history.back()); await expect.poll(() => page.evaluate(() => (window as any).__renamed.at(-1).name)).toBe(`Fictional Slow ${wait}`); await page.waitForTimeout(1500); await expect(page.getByTestId('v6-academy')).toBeVisible();
    await page.evaluate(() => { (window as any).__slow = 0; }); await button(page, 'Continue').click(); await expect(stepThree).toBeVisible();
  }
  // Back right after a new name, also while the app opens again: step 2 comes, and the app is never left (QA-DEF-13585).
  for (const [n, wait] of [0, 60, 150, 300, 500].entries()) {
    await button(page, 'Back').click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await name.fill(`Fictional Sunrise ${n}`); await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toHaveCount(0);
    await page.waitForTimeout(wait); await page.evaluate(() => history.back()); await expect(page.getByTestId('v6-academy'), `Back after ${wait} ms`).toBeVisible();
    await button(page, 'Continue').click(); await expect(stepThree).toBeVisible();
  }
});
