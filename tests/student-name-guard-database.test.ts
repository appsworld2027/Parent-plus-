// QA-DEF-6332 (S3): child names accepted zero-width, right-to-left override and look-alike (Cyrillic, fullwidth) characters, so two children could look identical on screen.
// Candidate 202612170300 adds a trigger on public.students: strip invisible format characters (keeping the joiners Indic scripts need), fold compatibility forms (NFKC),
// and refuse a name that mixes Latin with Cyrillic or Greek. Disposable PGlite, fictional names.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, academy] = [1, 11].map(id);
const legacy = ['\u0410arav Legacy', 'Zero\u200BWidth Legacy', '\uFF21nsh Legacy']; // Cyrillic A + Latin; zero-width space; fullwidth A
let db: PGlite; let n = 100;
const save = async (name: string) => { const sid = id(n++); await db.query('select public.save_student_profile($1,$2,$3,8,$4,$5,$6,$7::uuid[],$8)', [academy, sid, name, 'Fictional Parent', null, null, '{}', 'new']); return (await db.query<{ name: string }>('select name from public.students where id=$1', [sid])).rows[0].name; };
const code = async (p: Promise<unknown>) => { try { await p; return 'none'; } catch (e) { return (e as { code?: string }).code; } };
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec('reset role');
  await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'fictional-coach@example.test',now())`, [coach]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy')`, [academy, coach]);
  // Legacy rows written BEFORE the guard exists (hosted has some: mixed Latin+Cyrillic, invisible characters, NFKC-changing names).
  for (const [i, name] of legacy.entries()) await db.query('insert into public.students(id,academy_id,name,age_years) values ($1,$2,$3,8)', [id(900 + i), academy, name]);
  await db.exec(readFileSync('supabase/candidates/202612170300_student_name_guard.sql', 'utf8'));
  await db.exec(`set request.jwt.claim.sub='${coach}'; set role authenticated`);
}, 120_000);
afterAll(async () => { await db?.close(); });
describe('student names (QA-DEF-6332)', () => {
  it('invisible and direction-control characters are removed', async () => {
    expect(await save('\u202EAarav QA')).toBe('Aarav QA');
    expect(await save('Aa\u200Brav\u2060 QA\uFEFF')).toBe('Aarav QA');
    expect(await save('Aa\u200Drav QB')).toBe('Aarav QB');
  });
  it('fullwidth forms are folded to the plain letters', async () => expect(await save('\uFF21arav QC')).toBe('Aarav QC'));
  it('a name mixing Latin with Cyrillic or Greek look-alikes is refused', async () => {
    expect(await code(save('\u0410arav QD'))).toBe('22023'); // Cyrillic A
    expect(await code(save('Aar\u0430v QE'))).toBe('22023'); // Cyrillic a
    expect(await code(save('\u0391arav QF'))).toBe('22023'); // Greek Alpha
  });
  it('real names stay as typed: plain Latin, accents, Devanagari with its joiners, a Hindi-only name', async () => {
    expect(await save('Aarav Sharma')).toBe('Aarav Sharma');
    expect(await save('Zoë Núñez')).toBe('Zoë Núñez');
    expect(await save('\u0906\u0930\u0935 \u0936\u0930\u094D\u092E\u093E')).toBe('\u0906\u0930\u0935 \u0936\u0930\u094D\u092E\u093E');
    expect(await save('\u0915\u094D\u200D\u0937 Test')).toBe('\u0915\u094D\u200D\u0937 Test'); // ZWJ kept next to Indic script
    expect(await save('\u0410\u043D\u044F')).toBe('\u0410\u043D\u044F'); // a name wholly in Cyrillic is not mixed
  });
  it('legacy names survive a save that resends the same name (save_student_profile always sends it) and stay exactly as stored', async () => {
    for (const [i, name] of legacy.entries()) {
      expect(await code(db.query('select public.save_student_profile($1,$2,$3,9,$4,$5,$6,$7::uuid[],$8)', [academy, id(900 + i), name, 'Fictional Parent', null, null, '{}', 'new']))).toBe('none');
      const row = (await db.query<{ name: string; age: number }>('select name, age_years as age from public.students where id=$1', [id(900 + i)])).rows[0];
      expect(row.name).toBe(name); expect(row.age).toBe(9); // other fields saved, the unchanged name left alone
    }
  });
  it('a legacy child renamed to a bad name is still refused, and renamed to a good name is cleaned', async () => {
    const upd = (name: string) => db.query('select public.save_student_profile($1,$2,$3,9,$4,$5,$6,$7::uuid[],$8)', [academy, id(900), name, 'Fictional Parent', null, null, '{}', 'new']);
    expect(await code(upd('\u0410arav Other'))).toBe('22023');
    await upd('Aa\u200Brav Fixed'); expect((await db.query<{ name: string }>('select name from public.students where id=$1', [id(900)])).rows[0].name).toBe('Aarav Fixed');
  });
  it('a name that is only invisible characters is refused', async () => expect(await code(save('\u200B\u200B'))).not.toBe('none'));
});
