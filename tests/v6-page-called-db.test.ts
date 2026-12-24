// Is the name on a visitor's page the coach's own answer? supabase/candidates/202612252300_v6_page_called.sql on a DISPOSABLE in-memory database. Fictional data only. QA-DEF-14401.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { namesDatabase, owner } from './support/namesDatabase';

let db: PGlite, token = '';
beforeAll(async () => { ({ db, token } = await namesDatabase(['202612231997_v6_names_and_class_words', ...(process.env.BEFORE === '1' ? [] : ['202612252300_v6_page_called', '202612252300_v6_page_called'])])); }, 180_000);
afterAll(async () => { await db?.close(); });
async function guest(display: string, call: string | null) {
  await db.exec('reset role'); await db.query('update public.profiles set display_name=$2 where id=$1', [owner, display]); await db.query('insert into public.coach_profile(user_id,call_name) values ($1,$2) on conflict (user_id) do update set call_name=excluded.call_name', [owner, call]);
  await db.exec(`reset request.jwt.claim.sub; set role anon`); return (await db.query<{ r: any }>('select public.v6_page_extra($1) r', [token])).rows[0].r;
}
it.each([['Rohan Sen', 'Rohan Sir', true], ['Rohan Sen', 'Coach Raj', true], ['Meera Rao', 'Meera Ma’am', true], ['Rohan Sen', 'Appu', true], ['Rohan Sen', 'Rohan', false], ['Rohan Sen', ' rohan ', false], ['S. Kumar', 'Kumar', false], ['S Kumar', 'Kumar', false], ['A.B.Kumar', 'ABKumar', false], ['S. K. Rao', 'Rao', false], ['D’Souza Maria', 'D’Souza', false], ['मीरा राव', 'मीरा', false], ['मीरा राव', 'मीरा मैडम', true], ['Rohan Sen', 'Rohan Sen', false], ['Rohan Sen', null, false]] as const)('%s, answered %s: %s', async (name, call, own) => {
  const r = await guest(name, call); expect(r.called).toBe(own); if (own) expect(r.name).toBe(call);
});
it('a name that may not be shown is no answer, and a visitor learns yes or no only, never the full name', async () => {
  expect(await guest('Rohan Sen', 'Call 9876543210')).toMatchObject({ called: false }); const r = await guest('Rohan Sen', 'Rohan Sir'); expect(Object.keys(r).sort()).toEqual(['called', 'classes', 'gender', 'look', 'name', 'subject']); expect(JSON.stringify(r)).not.toContain('Sen');
  await expect(db.query(`select coach_private.coach_is_called('a', array['b'])`)).rejects.toThrow(/permission denied/);
});
