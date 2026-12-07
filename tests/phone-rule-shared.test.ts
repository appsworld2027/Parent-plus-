// One phone rule for the app and the server (P28 review of #360/#380): the JS rule in src/support/phoneRule.ts and the SQL rule in
// coach_private.text_has_phone (P102 #353, candidate 202612061520) must agree on every row below. The SQL side runs on a disposable
// in-memory PGlite database with the exported regex and digit mapping; if the candidate file is present, its own function must agree.
import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { PHONE_REGEX_SQL, DIGITS_FROM, DIGITS_TO, ZERO_WIDTH, hasPhone } from '../src/support/phoneRule';

const REFUSE = ['Call 9876543210 about pickup', 'mum on 98765 43210', '+91 98765-43210 please', '+91 98-765-432-10', 'dad 09876543210', '919876543210 whatsapp',
  '987 654 3210', '9876-543-210', '98-765-432-10', '98 76 54 32 10', '98765 432 10', '9 8 7 6 5 4 3 2 1 0', 'Call ９８７６５４３２１０', 'फोन ९८७६५४३२१०', 'ফোন ৯৮৭৬৫৪৩২১০', '௯௮௭௬௫௪௩௨௧௦',
  // Widened 7 Dec (P28 go, P102 #353): brackets, dots, Unicode spaces, and Gujarati/Gurmukhi/Kannada/Telugu/Malayalam/Odia digits.
  '(98765) 43210', '98765.43210', '98765\u00a043210', '98765\u202f43210', '+91 (98765) 43210', '+91.98765.43210', '987.654.3210', '9876.543.210', 'call 98765.43210', '(+91) 98765 43210', '(987) 654-3210',
  // Zero-width characters removed, 1-2 separators (P102 #353 @ 3955cc7, canonical per P28 7 Dec).
  '98765\u200b43210', '98765\u200c43210', '98765\u200d43210', '\ufeff9876543210', '98765--43210', '98765  43210', '૯૮૭૬૫૪૩૨૧૦', '੯੮੭੬੫੪੩੨੧੦', '೯೮೭೬೫೪೩೨೧೦', '౯౮౭౬౫౪౩౨౧౦', '൯൮൭൬൫൪൩൨൧൦', '୯୮୭୬୫୪୩୨୧୦'];
const ALLOW = ['Missed 3/12/2026 4/12/2026', 'Classes 17.30-18.30 19.30', 'Paid 500 300 200 100 so far', 'Fees 1500+2000+3000+4000', 'Roll 1234567890 starts with 1',
  '06/12/2026 10:30', '₹1,500 ₹2,000 ₹3,000', 'Invoice 20261206 for 4500', 'Ref 198765432101', 'Fee of 1500 unpaid since 2026-10-15', 'Late pick-up at 17:30 on 3 Dec',
  '06.12.2026 10.30', '6.12.2026 at 10.30', '(2026) 12 06', 'Batch (6) 12 kids', 'Times 6.30 7.30 8.30 9.30', 'Class (age 7) 17.30 to 18.30', 'Paid 1.500 and 2.000', '17.30-18.30 19.30', '98765/43210'];

let db: PGlite;
const sqlHasPhone = async (t: string) => (await db.query<{ p: boolean }>('select pg_catalog.translate($1, $2, $3) ~ $4 as p', [t, DIGITS_FROM + ZERO_WIDTH, DIGITS_TO, PHONE_REGEX_SQL])).rows[0].p;
beforeAll(async () => { db = new PGlite(); });

describe('shared phone rule: JS and SQL agree', () => {
  for (const t of REFUSE) it(`refuses ${JSON.stringify(t)} in JS and SQL`, async () => { expect(hasPhone(t)).toBe(true); expect(await sqlHasPhone(t)).toBe(true); });
  for (const t of ALLOW) it(`allows ${JSON.stringify(t)} in JS and SQL`, async () => { expect(hasPhone(t)).toBe(false); expect(await sqlHasPhone(t)).toBe(false); });
  // When P102's candidate is in the tree, its real coach_private.text_has_phone is loaded into PGlite and must agree on every row
  // (behaviour, not text: the SQL may write the digit/space mapping with U&'' escapes or chr()).
  it('the server candidate is in the tree and agrees with the JS rule on every row', async () => {
    const f = 'supabase/candidates/202612061520_support_case_no_phone.sql';
    expect(existsSync(f), `${f} must be in the tree (the server rule is canonical; P28 7 Dec)`).toBe(true);
    const fn = readFileSync(f, 'utf8').match(/create or replace function coach_private\.text_has_phone[\s\S]*?\$\$;/)?.[0];
    expect(fn, 'text_has_phone definition in the candidate').toBeTruthy();
    await db.exec(`create schema if not exists coach_private; ${fn}`);
    for (const t of [...REFUSE, ...ALLOW]) expect((await db.query<{ p: boolean }>('select coach_private.text_has_phone($1) as p', [t])).rows[0].p, t).toBe(hasPhone(t));
  });
});
