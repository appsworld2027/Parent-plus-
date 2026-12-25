// Candidate 202612141870 (lane L7, W5 packs 2): the pack-code checks accept 'skating' and 'martial_arts'. Additive: every
// earlier code still works, unknown codes are still refused (fail closed), and the candidate re-applies cleanly.
// Validated on a DISPOSABLE in-memory database only (never parentplus-dev). Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { ALL_PACK_CODES } from '../../src/curriculum';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, academy, batch, session] = [1, 11, 21, 31].map(id);
const CANDIDATE = 'supabase/candidates/202612141870_pack_codes_skating_martial_arts.sql';
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
async function code(sql: string, args: unknown[] = []) {
  await db.exec('savepoint e');
  try { await db.query(sql, args); await db.exec('release savepoint e'); return 'ok'; }
  catch (e: any) { await db.exec('rollback to savepoint e'); return e.code ?? String(e.message); }
}

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202612131800_coach_persona.sql', '202612141820_session_plans.sql']) await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec(readFileSync(CANDIDATE, 'utf8'));
  await db.exec(readFileSync(CANDIDATE, 'utf8')); // re-applies cleanly
  await db.exec(readFileSync('supabase/candidates/202612233010_v6_course_codes.sql', 'utf8')); // the V6 subjects with a course of their own
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1)', [owner]);
  await db.query('insert into public.academies(id, owner_id, name) values ($1,$2,$3)', [academy, owner, 'Fictional Skate Studio']);
  await db.query(`insert into public.batches(id, academy_id, name) values ($1,$2,'Fictional Skates')`, [batch, academy]);
  await db.query(`insert into public.class_sessions(id, academy_id, batch_id, starts_at, ends_at) values ($1,$2,$3,'2026-12-15T10:00:00Z','2026-12-15T10:45:00Z')`, [session, academy, batch]);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

describe('candidate 1870: pack codes include skating and martial_arts', () => {
  it('coach_persona.expertise accepts every app pack code (the app list and the database list agree)', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, expertise) values ($1, $2::text[])`, [owner, ALL_PACK_CODES])).toBe('ok');
  });
  it('coach_persona.expertise still refuses an unknown code', async () => {
    await as(owner);
    expect(await code(`insert into public.coach_persona(user_id, expertise) values ($1, '{parkour}')`, [owner])).toBe('23514');
  });
  it('coach_persona_save accepts the new primary subjects and refuses unknown ones', async () => {
    await as(owner);
    const save = (p: unknown) => code('select public.coach_persona_save(patch => $1::jsonb)', [JSON.stringify(p)]);
    expect(await save({ primary: 'martial_arts' })).toBe('ok');
    expect(await save({ primary: 'skating' })).toBe('ok');
    expect(await save({ primary: 'parkour' })).toBe('22023');
  });
  it('session_plans.pack accepts the new codes and still refuses unknown ones', async () => {
    await as(owner);
    const ins = (pack: string) => code(`insert into public.session_plans(batch_id, session_id, pack, status, plan)
      values ($1,$2,$3,'draft',jsonb_build_object('pack',$3::text))`, [batch, session, pack]);
    expect(await ins('skating')).toBe('ok');
    expect(await ins('parkour')).toBe('23514');
  });
  it('a lesson kept when a class starts is only ever added: a second one is refused and the coach’s own stays (V6, review P297)', async () => {
    await db.exec(`reset role; delete from public.session_plans; set request.jwt.claim.sub='${owner}'; set role authenticated`);
    await db.query(`select public.save_session_plan($1,$2,'drawing','approved','{"pack":"drawing","own":"Bring the blue rope"}'::jsonb)`, [batch, session]);
    await db.exec('savepoint s'); const again = await db.query(`insert into public.session_plans(batch_id,session_id,pack,status,plan) values ($1,$2,'drawing','approved','{"pack":"drawing"}'::jsonb)`, [batch, session]).then(() => 'ok', e => (e as { code?: string }).code);
    await db.exec('rollback to savepoint s'); expect(again).toBe('23505'); expect((await db.query(`select version, plan->>'own' own from public.session_plans`)).rows).toEqual([{ version: 1, own: 'Bring the blue rope' }]);
  });
});
