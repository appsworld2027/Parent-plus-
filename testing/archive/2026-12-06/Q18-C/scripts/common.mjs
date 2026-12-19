export const RUN = 'q21r1';
export const PW = process.env.Q21_TEST_PASSWORD; if (!PW) throw new Error('set Q21_TEST_PASSWORD (fictional dev accounts)');
export const EM = who => `qa-q21-${RUN}-${who}@example.test`;
export const ACADEMY = `Q21 Fictional Academy ${RUN}`;
export const BATCH = `Q21 Clay ${RUN}`;
export const STATE = who => new URL(`../.state-${who}.json`, import.meta.url).pathname;
export async function signupVia(page, base, path, who) {
  await page.goto(base + path);
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByLabel('Confirm password', { exact: true }).fill(PW);
  const t0 = Date.now();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  return t0;
}
export async function signinVia(page, base, path, who) {
  await page.goto(base + path);
  await page.getByLabel('Email address', { exact: true }).fill(EM(who));
  await page.getByLabel('Password', { exact: true }).fill(PW);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
export async function dump(page, tag) { console.log(`--- ${tag} ${page.url()}\n` + (await page.locator('body').innerText()).slice(0, 2500)); }
// Sessions live in sessionStorage (storageState does not carry them), so every script signs in again.
export async function login(page, base, who) {
  const path = who === 'coach' ? '/' : '/parent';
  await signinVia(page, base, path, who);
  if (who === 'coach') await page.getByText('Needs you').first().waitFor({ timeout: 60000 });
  else await page.getByRole('tab', { name: 'Parent Explore', exact: true }).waitFor({ timeout: 60000 });
}
