// P303 tester A: helpers of the setup, look, identity and growth checks.
import type { Page } from '@playwright/test';
import { b, check, phone, PASS, sql, words, shot, type Who } from './kit';
export * from './kit';
export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const mailOf = (tag: string) => `q303-a-${tag}-${id()}@example.test`;
export const t9 = (p: Page, id: string) => p.getByTestId(`v6-${id}`);
export const today = async (p: Page) => { await t9(p, 'today').waitFor({ timeout: 25000 }); await b(p, 'Personalize your Profile').first().or(p.getByText('Ideas', { exact: true }).first()).first().waitFor({ timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(500); };
export const home = async (p: Page) => { await p.goto('/'); await today(p); await p.waitForTimeout(700); };
export const menu = async (p: Page, x: string) => { await home(p); await b(p, 'Menu').first().click(); await t9(p, 'menu').waitFor(); await p.waitForTimeout(300); await b(p, new RegExp(x + ' ?›?$')).first().click(); await p.waitForTimeout(900); };
export const kit = async (p: Page, x: RegExp) => { await menu(p, 'Marketing kit'); await b(p, x).first().click(); await p.waitForTimeout(1200); };
export const yours = async (p: Page) => { await home(p); await b(p, 'Personalize your Profile').first().click(); await t9(p, 'personalise').waitFor(); await p.waitForTimeout(500); };
/** Create an account and stand on Your profile. */
export async function signUp(p: Page, email: string) { await p.goto('/'); await b(p, /Get started|Open my invitation/).click(); await p.getByLabel('Email', { exact: true }).fill(email); await p.getByLabel('Password', { exact: true }).fill(PASS); await p.getByLabel('Confirm password', { exact: true }).fill(PASS); await b(p, 'Create account').click(); }
export async function profile(p: Page, name: string, subjects: string[], gender?: string) {
  await t9(p, 'profile').waitFor({ timeout: 20000 }); await p.getByLabel('Name', { exact: true }).fill(name);
  for (const s of subjects) { const own = p.getByRole('checkbox', { name: s, exact: true }); if (await own.count()) await own.first().click(); else { const box = p.getByLabel('Search subjects'); if (!await box.count()) await b(p, /Other/).first().click(); await box.fill(s); await p.getByRole('checkbox', { name: s, exact: true }).first().click(); } }
  if (gender) await p.getByRole('radio', { name: gender, exact: true }).click();
}
export const next = (p: Page) => b(p, 'Continue').click();
/** The colours that must be one accent on Today. */
export const accents = (p: Page) => p.evaluate(() => { const by = (n: string) => [...document.querySelectorAll<HTMLElement>('[role=button],button')].filter(e => (e.getAttribute('aria-label') || e.textContent || '').trim().startsWith(n)), cs = (e?: Element | null) => (e ? getComputedStyle(e) : null);
  const ring = by('Personalize your Profile')[0], r = cs(ring), stroke = (e?: Element) => { const s = e?.querySelector('svg'), q = s?.querySelector('[stroke]') ?? s; return q ? getComputedStyle(q).stroke : 'none found'; };
  const inner = ring?.lastElementChild as HTMLElement | null;
  return { ring: r ? (parseFloat(r.borderTopWidth) > 0 ? r.borderTopColor : inner ? cs(inner)!.borderTopColor : r.backgroundColor) : '-', band: cs(by('Next class')[0])?.backgroundColor ?? '-', add1: cs(by('Add Students')[0])?.backgroundColor ?? '-', add2: cs(by('Add a Batch')[0])?.backgroundColor ?? '-', schedule: stroke(by('Schedule')[0]), ideas: stroke(by('Ideas')[0]), growth: stroke(by('Growth')[0]) }; });
/** Every picture address on the screen that names a character, and the avatars drawn. */
export const people = (p: Page) => p.evaluate(() => { const out = new Set<string>(); document.querySelectorAll('*').forEach(e => { if (!(e as HTMLElement).offsetParent && getComputedStyle(e).position !== 'fixed') return; const s = getComputedStyle(e).backgroundImage + ' ' + (e.getAttribute('src') ?? '') + ' ' + (e.getAttribute('href') ?? ''); for (const m of s.matchAll(/[\w./-]*(?:character|scene)[\w./-]*/g)) out.add(m[0].split('/').slice(-2).join('/')); }); return [...out]; });
export { check, phone, sql, words, shot, type Who };
