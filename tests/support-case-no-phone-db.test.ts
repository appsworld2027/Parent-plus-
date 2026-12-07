// QA-DEF-2507: the case summary says "(no phone numbers)"; the server refuses a summary that carries one (22023), however it
// is written. Validates supabase/candidates/202612061520_support_case_no_phone.sql on a DISPOSABLE in-memory database only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const owner = id(1), academy = id(11);
let db: PGlite;
const load = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
async function open(summary: string, fn = 'open_support_case') {
  await db.exec(`savepoint e; set request.jwt.claim.sub='${owner}'; set role authenticated;`);
  try { await db.query(`select public.${fn}($1,'safety','normal',$2)`, [academy, summary]); await db.exec('reset role; release savepoint e'); return 'ok'; }
  catch (e: any) { await db.exec('rollback to savepoint e; release savepoint e; reset role'); return `${e.code}:${e.message}`; }
}
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300076_support_cases', '202612051880_support_case_owner_alert', '202612061520_support_case_no_phone']) await load(f);
  await db.exec('reset role'); await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'o@example.test',now())`, [owner]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Studio')`, [academy, owner]); });
afterEach(async () => { await db.exec('reset role; rollback'); });
describe('QA-DEF-2507 no phone numbers in a case summary', () => {
  it('refuses the QA example and other ways of writing a number', async () => {
    for (const s of ['Call 9876543210 about pickup', 'Call +91 98765 43210', 'ring 98765-43210 today', 'call 9 8 7 6 5 4 3 2 1 0', 'call ９８７６５４３２１０', 'mother 919876543210', 'dad 098765 43210', 'call 987 654 3210', '+91-9876-543-210', 'call 98765.43210', '(+91) 98765 43210', '(987) 654-3210', '98765\u200b43210', '98765\u200c43210', '98765\u200d43210', '98765\ufeff43210', '\ufeff9876543210', '98765--43210', '98765  43210', '(98765) 43210', 'call 98765 43210', 'call 98765 43210', 'Gujarati ૯૮૭૬૫૪૩૨૧૦', 'Gurmukhi ੯੮੭੬੫੪੩੨੧੦', 'Kannada ೯೮೭೬೫೪೩೨೧೦', 'Telugu ౯౮౭౬౫౪౩౨౧౦', 'Malayalam ൯൮൭൬൫൪൩൨൧൦', 'Odia ୯୮୭୬୫୪୩୨୧୦', 'mum on 98765 43210', '+91 98-765-432-10 please', 'dad 09876543210', '919876543210 whatsapp'])
      expect(await open(s), s).toMatch(/^22023:Remove phone numbers/);
  });
  it('the urgent v2 path is refused the same way', async () => { expect(await open('Call 9876543210', 'open_support_case_v2')).toMatch(/^22023:Remove phone numbers/); });
  it('ordinary summaries with small numbers still open a case', async () => {
    for (const s of ['Fell at 4:30 pm near gate 2', 'Fee of 1500 unpaid for 2 months', 'Pickup late 3 times in 10 days',
      '06/12/2026 10:30', '₹1,500 ₹2,000 ₹3,000', 'Dates 06-12-2026 and 13-12-2026', 'Paid 1500 2000 3000 on 3 visits', 'Invoice 20261206 for 4500', 'Roll 1234567890 at school',
      '17.30-18.30 19.30', 'Paid 500 300 200 100', '1500+2000+3000+4000', 'Missed 3/12/2026 4/12/2026', 'Fee of 1500 unpaid since 2026-10-15', '₹1,500 ₹2,000', 'Class (age 7) 17.30 to 18.30', 'Paid 1.500 and 2.000', 'Times 6.30 7.30 8.30 9.30'])
      expect(await open(s), s).toBe('ok');
  });
});
