// "offline" in the name: only such files run on GitHub with the shared sign-in too (.github/workflows/checks.yml), and that is where this fault was.
// QA-DEF-15164: one coach, two tabs, and a sign-out in one of them (10-V6.6-CHANGES section 5: video and photo are gone at sign-out). Where the tabs share the sign-in (the preview; V6_SHARED_SIGN_IN=1) the other tab leaves too;
// where each tab has its own (production) the other one is still signed in and goes on.
import { expect, test, type Page } from '@playwright/test';
import { PHONE, allOff, openRecord, sheet, urls, watch } from './record-support';
import { SUBJECTS, button, people, signIn } from './studentsBackend';

test.use(PHONE);
const SHARED = process.env.V6_SHARED_SIGN_IN === '1', setup = { data: people(SUBJECTS[0], { 'rpc class_memory': [[]], 'rpc class_media_agreements': [[]] }) };
const signOut = async (page: Page) => { await button(page, 'Menu').click(); await button(page, /Settings/).click(); await button(page, 'Sign out').click(); await page.getByRole('button', { name: /and sign out$/ }).click({ timeout: 4_000 }).catch(() => undefined); await expect(button(page, 'I already have an account')).toBeVisible(); };
/** The second tab, signed in as well: with a shared sign-in it is so by itself and shows no form. */
async function both(a: Page, b: Page) { await watch(b); await signIn(b, SUBJECTS[0], setup); a.setDefaultTimeout(SHARED ? 3_000 : 0); await signIn(a, SUBJECTS[0], setup).catch(e => { if (!SHARED) throw e; }); a.setDefaultTimeout(0); await expect(a.getByTestId('v6-bottombar')).toBeVisible(); await b.bringToFront(); await openRecord(b); }
const film = async (b: Page) => { await button(b, /^Record video/).click(); await expect(b.getByTestId('v6-camera').locator('video')).toBeVisible(); await button(b, 'Start recording').click(); await expect(button(b, 'Stop and review')).toBeEnabled(); };

for (const state of ['recording', 'checking a video'] as const) test(`${state} while the coach signs out in the other tab`, async ({ context }) => {
  test.setTimeout(60_000); const a = await context.newPage(), b = await context.newPage(); await both(a, b); await film(b); if (state === 'checking a video') { await b.waitForTimeout(700); await button(b, 'Stop and review').click(); await expect(b.getByTestId('v6-film')).toBeVisible(); expect(await urls(b)).toBeGreaterThan(0); }
  await a.bringToFront(); await signOut(a);
  if (SHARED) { await expect(b.getByTestId('v6-bottombar')).toHaveCount(0); await expect(b.locator('video')).toHaveCount(0); await allOff(b); await expect.poll(() => urls(b)).toBe(0); await expect(b.getByRole('button', { name: 'Sign in', exact: true }).or(button(b, 'I already have an account')).first()).toBeVisible(); }
  else { await b.waitForTimeout(1_000); await expect(state === 'recording' ? sheet(b) : b.getByTestId('v6-film')).toBeVisible(); }
});
