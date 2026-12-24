// P303: the kit itself works: one new coach through the screens, one made from rows.
import { test } from '@playwright/test';
import { check, into, make, onboard, phone, shot, words } from './kit';
test('found the app', async ({ browser }) => { const p = await phone(browser); const seen: string[] = []; await onboard(p, { email: `q303-smoke-${Date.now()}@example.test`, name: 'Asha Rao', gender: 'Female' }, async n => { seen.push(n); }); await shot(p, 'smoke-today'); check('SMOKE order', seen.join() === 'welcome,auth,profile,academy,schedule,week,snapshot,personalise', seen); check('SMOKE words', true, await words(p)); });
test('from rows', async ({ browser }) => { const s = make('smoke', "o=coach('sm','Meera',('football',)); b=batch(o,'Squad'); weekly(o,b,[1,3,5]); kid(o,'Om Test',[b]); out(OUT,o=o,b=b)"); const p = await phone(browser); await into(p, s.o.email); await shot(p, 'smoke-rows'); check('SMOKE rows', /1 student · choose a course/.test(await words(p)), await words(p)); });
