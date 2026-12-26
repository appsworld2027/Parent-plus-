// W7 helpers for the app running against REAL local services (Postgres with every migration and candidate, GoTrue, PostgREST). See README.md.
import { execFileSync } from 'node:child_process';
import type { Page } from '@playwright/test';
export const SHOTS = process.env.W7_SHOTS ?? '/tmp/claude-0/s/088294314898/scratchpad/shots/';
export const PASS = 'fictional-pass-9';
export const b = (page: Page, n: string | RegExp) => page.getByRole('button', { name: n, ...(typeof n === 'string' ? { exact: true } : {}) });
/** Your page in V6.5: publishes, and comes back to it from the celebration and Share your page. A refusal shows no celebration, so then it is simply still there. */
export async function publishPage(page: Page) {
  await b(page, 'Publish my page').click(); const seen = await page.getByTestId('v6-published').waitFor({ timeout: 6000 }).then(() => true, () => false); if (!seen) return;
  await b(page, 'Share it now').click({ timeout: 3000 }).catch(() => undefined); /* it goes on by itself after 4 seconds */ await page.getByTestId('v6-pubshare').waitFor(); await b(page, 'Back').click(); await page.getByTestId('v6-page').waitFor();
}
/** Create & share, by way of a live page. */
export async function moreWays(page: Page) { await b(page, 'Share').click(); await b(page, /^More ways to share/).click(); }
export function watch(page: Page) { const log: string[] = []; page.on('console', m => { if (m.type() === 'error') log.push(m.text().slice(0, 220)); }); page.on('pageerror', e => log.push('PAGEERROR ' + e.message));
  page.on('response', r => { if (r.status() >= 400) log.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 160)}`); }); return log; }
/** Names what is on screen: the route test id, the words, and every control. */
export async function dump(page: Page, name: string, wait = 700) {
  await page.waitForTimeout(wait); await page.screenshot({ path: `${SHOTS}${name}.png` });
  const out = await page.evaluate(() => ({ route: [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid'))[0], words: document.body.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 1500),
    controls: [...document.querySelectorAll('button,[role=button],[role=checkbox],[role=radio],[role=tab],[role=switch],[role=link],a,input,textarea')].map(e => e.getAttribute('aria-label') || (e.textContent || '').trim() || (e as HTMLInputElement).placeholder).join(' · ').slice(0, 1200) }));
  console.log(`## ${name} [${out.route}]\n   W: ${out.words}\n   C: ${out.controls}`); return out;
}
export async function signIn(page: Page, email: string) { await page.goto('/'); await b(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill(email); await page.getByLabel('Password', { exact: true }).fill(PASS); await b(page, 'Sign in').click(); }
export type Coach = { email: string; name: string; subjects?: string[]; gender?: 'Female' | 'Male'; week?: string | null; call?: string };
/** Welcome to Today, as a new coach does it. */
export async function onboard(page: Page, c: Coach, each: (n: string) => Promise<unknown> = async () => {}) {
  await page.goto('/'); await each('welcome'); await b(page, /Get started/).click(); await each('auth');
  await page.getByLabel('Email', { exact: true }).fill(c.email); await page.getByLabel('Password', { exact: true }).fill(PASS); await page.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(page, 'Create account').click();
  await page.getByTestId('v6-profile').waitFor(); await page.getByLabel('Name', { exact: true }).fill(c.name); if (c.call) await page.getByLabel('What kids and parents call you', { exact: true }).fill(c.call);
  for (const s of c.subjects ?? ['Drawing & Art']) await page.getByRole('checkbox', { name: s, exact: true }).click();
  if (c.gender) await page.getByRole('radio', { name: c.gender, exact: true }).or(b(page, c.gender)).first().click(); await each('profile'); await b(page, 'Continue').click();
  await page.getByTestId('v6-academy').waitFor(); await each('academy'); await b(page, 'Continue').click(); await page.getByTestId('v6-b_schedule').waitFor(); await each('schedule');
  if (c.week === null) { await b(page, 'I’ll add this later').click(); return; }
  await b(page, '⌨ Text').click(); await page.getByLabel('Your schedule', { exact: true }).fill(c.week ?? 'Mon Wed Fri 4pm Beginners, Tue Thu 5pm Advanced'); await b(page, 'Read my schedule').click(); await page.getByTestId('v6-b_review').waitFor(); await each('week');
  await b(page, 'Confirm my week').click(); await b(page, /profile is ready/).click({ timeout: 15000 }); await each('snapshot'); await b(page, /Looks good/).click(); await each('personalise'); await b(page, 'Continue to Today').click(); await page.getByTestId('v6-today').waitFor(); await page.getByText('Personalize').first().waitFor();
}
/** Reads or arranges rows in the disposable local database (never the hosted one). Returns lines of tab-separated values. */
export function sql(q: string): string[] { return execFileSync('psql', ['-h', '/tmp', '-p', '55432', '-U', 'postgres', '-qAt', '-F', '\t', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).split('\n').filter(Boolean); }
/** Moves this coach's next class so that it started `minutesAgo` minutes ago (negative: starts later) and lasts an hour. */
export function classNow(email: string, minutesAgo = 10) { return sql(`update class_sessions set starts_at=date_trunc('minute',now())-interval '${minutesAgo} min', ends_at=date_trunc('minute',now())-interval '${minutesAgo} min'+interval '60 min' where id=(select s.id from class_sessions s join academies a on a.id=s.academy_id join auth.users u on u.id=a.owner_id where u.email='${email}' and s.ends_at>now() order by s.starts_at limit 1) returning id`); }
