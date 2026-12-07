// One phone rule for the app and the server (P28 review of #360/#380): the JS rule in src/support/phoneRule.ts and the SQL rule in
// coach_private.text_has_phone (P102 #353, candidate 202612061520) must agree on every row below. The SQL side runs on a disposable
// in-memory PGlite database with the exported regex and digit mapping; if the candidate file is present, it must use the same strings.
import { existsSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { PHONE_REGEX_SQL, DIGITS_FROM, DIGITS_TO, hasPhone } from '../src/support/phoneRule';

const REFUSE = ['Call 9876543210 about pickup', 'mum on 98765 43210', '+91 98765-43210 please', '+91 98-765-432-10', 'dad 09876543210', '919876543210 whatsapp',
  '987 654 3210', '9876-543-210', '98-765-432-10', '98 76 54 32 10', '98765 432 10', '9 8 7 6 5 4 3 2 1 0', 'Call ９８７６５４３２１０', 'फोन ९८७६५४३२१०', 'ফোন ৯৮৭৬৫৪৩২১০', '௯௮௭௬௫௪௩௨௧௦'];
const ALLOW = ['Missed 3/12/2026 4/12/2026', 'Classes 17.30-18.30 19.30', 'Paid 500 300 200 100 so far', 'Fees 1500+2000+3000+4000', 'Roll 1234567890 starts with 1',
  '06/12/2026 10:30', '₹1,500 ₹2,000 ₹3,000', 'Invoice 20261206 for 4500', 'Ref 198765432101', 'Fee of 1500 unpaid since 2026-10-15', 'Late pick-up at 17:30 on 3 Dec'];

let db: PGlite;
const sqlHasPhone = async (t: string) => (await db.query<{ p: boolean }>('select pg_catalog.translate($1, $2, $3) ~ $4 as p', [t, DIGITS_FROM, DIGITS_TO, PHONE_REGEX_SQL])).rows[0].p;
beforeAll(async () => { db = new PGlite(); });

describe('shared phone rule: JS and SQL agree', () => {
  for (const t of REFUSE) it(`refuses ${JSON.stringify(t)} in JS and SQL`, async () => { expect(hasPhone(t)).toBe(true); expect(await sqlHasPhone(t)).toBe(true); });
  for (const t of ALLOW) it(`allows ${JSON.stringify(t)} in JS and SQL`, async () => { expect(hasPhone(t)).toBe(false); expect(await sqlHasPhone(t)).toBe(false); });
  it('the server candidate, when in the tree, uses exactly this regex and digit mapping', () => {
    const f = 'supabase/candidates/202612061520_support_case_no_phone.sql';
    if (!existsSync(f)) return; // #353 not merged into this branch yet; the PGlite rows above already pin the rule
    const sql = readFileSync(f, 'utf8');
    expect(sql).toContain(`'${PHONE_REGEX_SQL}'`); expect(sql).toContain(`'${DIGITS_FROM}'`); expect(sql).toContain(`'${DIGITS_TO}'`);
  });
});
