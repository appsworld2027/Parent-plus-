// P303 A: "What kids and parents call you" and what kids and parents then read.
import { test } from '@playwright/test';
import { b, check, kit, mailOf, menu, next, phone, profile, shot, signUp, sql, t9, today, words } from './a-kit';
import { publishPage } from '../w7/real';
for (const call of ['Rohan Sir', '']) test('called ' + (call || 'nothing'), async ({ browser }) => {
  const p = await phone(browser), m = mailOf('call'); await signUp(p, m); await profile(p, 'Rohan Sen', ['Drawing & Art'], 'Male'); if (call) await p.getByLabel('What kids and parents call you', { exact: true }).fill(call); await next(p); await t9(p, 'academy').waitFor(); await next(p); await t9(p, 'b_schedule').waitFor({ timeout: 15000 });
  await b(p, '⌨ Text').click(); await p.getByLabel('Your schedule', { exact: true }).fill('Mon 4pm Beginners'); await b(p, 'Read my schedule').click(); await b(p, 'Confirm my week').click(); await b(p, /profile is ready/).click({ timeout: 20000 }); await t9(p, 'profprev').waitFor(); await p.waitForTimeout(700);
  const k = call ? '1' : '0', stored = sql(`select call_name from coach_profile c join auth.users u on u.id=c.user_id where u.email='${m}'`), seen: Record<string, string[]> = {}, who = async (n: string) => { seen[n] = (await words(p)).split(' | ').filter(x => /Rohan/.test(x)); };
  await who('snapshot'); await p.getByText('Edit with the full library').scrollIntoViewIfNeeded(); await shot(p, 'CALL-' + k); await b(p, /Skip to Today/).click(); await today(p); await who('today'); for (const [n, x] of [['card', /Digital card/], ['poster', /Poster/], ['wa', /WhatsApp/], ['brochure', /Brochure/]] as const) { await kit(p, x); await who(n); if (n === 'card') await shot(p, 'CALL-card-' + k); }
  await menu(p, 'Your page'); await publishPage(p); await p.getByText(/^Live · /).waitFor(); const tok = sql(`select token from coach_pages c join auth.users u on u.id=c.user_id where u.email='${m}'`)[0], g = await phone(browser); await g.goto('/c/' + tok); await g.waitForTimeout(2200); await b(g, 'Enquire now').last().click(); await g.waitForTimeout(500); seen.guest = (await words(g)).split(' | ').filter(x => /Rohan/.test(x)); await shot(g, 'CALL-guest-' + k);
  check(`CALL ${call || 'blank'}`, Object.values(seen).flat().every(x => !/Rohan/.test(x) || (call ? /Rohan Sir/ : /Coach Rohan|Hi Rohan/).test(x)), [stored, seen]);
});
