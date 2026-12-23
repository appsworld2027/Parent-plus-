// A coach's look, profile and name that live in the test, so two browsers signed in as the same fictional coach share them.
import type { BrowserContext, Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';

export type Account = { profile: { gender: 'F' | 'M' | null; expertise: string[] }; look: Record<string, unknown> | null; offline?: boolean; name?: string };
export async function signIn(page: Page, account: Account) {
  await backend(page, { academy: true });
  await page.exposeFunction('__look', (table: string, body: Record<string, unknown> | null) => {
    if (account.offline) return null;
    if (body) account.look = { ...account.look, ...body };
    return { data: table === 'coach_profile' ? account.profile : table === 'profiles' ? { display_name: account.name ?? 'Ananya' } : account.look };
  });
  // Added after the transport fixture, so it sees these three tables first.
  await page.addInitScript(() => {
    const next = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input), table = /\/rest\/v1\/(coach_look|coach_profile|profiles)\b/.exec(url)?.[1];
      if (!table) return next(input, init);
      const sent = (init?.method ?? 'GET') === 'POST' ? JSON.parse(String(init!.body)) : null;
      const got = await (window as any).__look(table, Array.isArray(sent) ? sent[0] : sent);
      if (!got) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(got.data ? [got.data] : []), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
  });
  await page.goto('/'); await page.getByRole('button', { name: 'I already have an account', exact: true }).click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
/** Route `personalise`: Today → Personalize (V6-SCR-09, "Reached from"). */
export async function openPersonalise(page: Page) {
  await page.getByRole('button', { name: /^Personali[sz]e/ }).first().click();
  await page.getByTestId('v6-personalise').waitFor();
  // The sign-in confirmation is not part of this screen.
  await page.getByRole('button', { name: 'Dismiss notification', exact: true }).click({ timeout: 3000 }).catch(() => undefined);
}
export async function openLibrary(page: Page) {
  await openPersonalise(page);
  await page.getByRole('button', { name: 'Browse the full library', exact: true }).click();
  await page.getByTestId('v6-library').waitFor();
}
/** The four subjects V6 draws: our code, the prototype's code, and the gender its sample coach has. */
export const SUBJECTS = [['drawing', 'drawing', 'F'], ['phonetics', 'phonetics', 'F'], ['gymnastics', 'gym', 'M'], ['football', 'football', 'M']] as const;
export const account = (code: string, gender: 'F' | 'M', look: Record<string, unknown> | null = null): Account => ({ profile: { gender, expertise: [code] }, look });
