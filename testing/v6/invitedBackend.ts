// A fictional invited coach for the V6 invited specs: the app's usual fake backend plus the answers of candidate 202612231600.
import { expect, type Browser, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { prototype } from './compare';

export const PHONE_OWN = ['9:41', '▂▄▆ ᯤ ▮'];
export const TOKEN = 'c'.repeat(64);
export const SUBJECTS = [['drawing', 'drawing'], ['phonetics', 'phonetics'], ['gym', 'gymnastics'], ['football', 'football']] as const;
export type ClassRow = { name: string; days: number[]; sessions: number; age_min: number; age_max: number };
export type Fake = { status?: string; step?: string | null; subject?: string; classes?: ClassRow[]; accepted?: number; asked?: number; saved: string[]; acceptFails?: boolean; suggested?: string };

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Signs a new coach in through an invite link and lands on the screen the server says. */
export async function invited(page: Page, fake: Fake = { saved: [] }) {
  await backend(page, { academy: false });
  // backend() answers from inside the page (window.fetch), so these are answered there too, from this object.
  await page.exposeFunction('__invited', (name: string, body: any) => {
    let data: unknown = null;
    if (name === 'v6_invite_state') {
      const status = fake.status ?? (fake.step ? 'joined' : 'valid');
      data = status === 'valid' || status === 'joined' ? { status, academy_name: 'Sunrise Arts Academy', owner_name: 'Meera Rao', class_name: null, subject: fake.subject ?? 'drawing', step: fake.step ?? null, suggested_name: fake.suggested ?? '' } : { status };
    } else if (name === 'v6_accept_invite') {
      fake.accepted = (fake.accepted ?? 0) + 1;
      if (fake.acceptFails) return { status: 400, data: { code: '42501', message: 'Invite not available' } };
      fake.step ??= 'verify'; data = { step: fake.step };
    } else if (name === 'v6_invited_step') { fake.saved.push(body.p_step); fake.step = body.p_step; data = body.p_step; }
    else if (name === 'v6_invited_classes') data = fake.classes ?? [];
    else if (name === 'v6_ask_role_change') { fake.asked = (fake.asked ?? 0) + 1; data = true; }
    return { status: 200, data };
  });
  await page.addInitScript(() => {
    const next = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input);
      // The coach's own two rows, which the usual fake does not hold.
      if (/\/rest\/v1\/(profiles|coach_profile)(\?|$)/.test(url)) return new Response((init?.method ?? 'GET') === 'GET' ? '[]' : null, { status: (init?.method ?? 'GET') === 'GET' ? 200 : 204, headers: { 'Content-Type': 'application/json' } });
      if (url.includes('/rest/v1/rpc/save_coach_profile_extras')) return new Response(null, { status: 204 });
      if (!url.includes('/rest/v1/rpc/v6_')) return next(input, init);
      const r = await (window as any).__invited(new URL(url).pathname.split('/').pop(), JSON.parse(String(init?.body ?? '{}')));
      return new Response(JSON.stringify(r.data), { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
  });
  await signIn(page, `/?coach_invite=${TOKEN}`);
  return fake;
}
export async function signIn(page: Page, url: string) {
  await page.goto(url);
  // An invite link opens the invited Welcome (V6-SCR-01).
  await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
}
export async function shown(page: Page, testId: string) { await expect(page.getByTestId(testId)).toBeVisible();
  // The app's "Signed in" notice leaves by itself; V6 screens are compared without it.
  const notice = page.getByText('Your account is connected.', { exact: false }); await notice.first().waitFor({ timeout: 1000 }).catch(() => undefined); // it may arrive just after the screen
  await expect(notice).toHaveCount(0, { timeout: 8000 }); await page.mouse.move(0, 0); }
/** The locked prototype on `route` for one of its four subjects. */
export const v6Screen = (browser: Browser, route: string, subject: string) => prototype(browser, route, { state: `S.exp='${subject}';S.teach=['${subject}'];S.theme=0;S.pal=0;S.sessions=[]` });
