// Validates supabase/candidates/202612231000_content_library.sql on a DISPOSABLE in-memory database only. Not applied to any hosted project.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { LOOK, PICTURES } from '../src/library';
import { supabaseDatabase } from './support/supabaseDatabase';

const [ana, neha] = [1, 2].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const sql = readFileSync('supabase/candidates/202612231000_content_library.sql', 'utf8');
const screens = readFileSync('supabase/candidates/202612231200_library_screens.sql', 'utf8');
const road = readFileSync('supabase/candidates/202612231210_library_road.sql', 'utf8');
const photos = readFileSync('supabase/candidates/202612240900_library_welcome_photos.sql', 'utf8');
const again = readFileSync('supabase/candidates/202612253200_library_welcome_photos_2.sql', 'utf8');
const third = readFileSync('supabase/candidates/202612282000_library_welcome_photos_3.sql', 'utf8');
const avatars = readFileSync('supabase/candidates/202612271000_v6_avatars.sql', 'utf8');
let db: PGlite;
const as = async (user: string | null) => { await db.exec('reset role'); await db.exec(user ? `set request.jwt.claim.sub = '${user}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'); };
const run = async (q: string) => { try { return { rows: (await db.query<any>(q)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code) }; } };

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role'); for (const s of [sql, screens, sql, screens, road, road, photos, photos, again, again, third, third, avatars, avatars]) await db.exec(s);   // twice: re-runnable
  for (const [u, e] of [[ana, 'a'], [neha, 'n']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
});

describe('content library tables', () => {
  it('offer exactly the ids the app ships', async () => {
    const want = [...LOOK.themes.map(x => `theme:${x.id}`), ...LOOK.palettes.map(x => `palette:${x.id}`), ...LOOK.avatars.map(x => `avatar:${x.id}`), ...LOOK.tones.map(x => `tone:${x.id}`), ...LOOK.fonts.map(x => `font:${x.id}`), ...LOOK.textSizes.map(x => `size:${x.id}`)].sort();
    await as(null); expect((await run('select id from public.library_item')).rows.map(r => r.id).sort()).toEqual(want);
  });
  it('list exactly the pictures the app ships, one per subject and gender', async () => {
    await as(null); const { rows } = await run('select id, gender, path from public.library_picture');
    expect(rows.map(r => `${r.id} ${r.path}`).sort()).toEqual(PICTURES.map(p => `${p.id} ${p.files[0].path}`).sort());
    expect(rows.filter(r => r.id.startsWith('character/') && r.gender === 'F')).toHaveLength(25);
    expect((await run('delete from public.library_picture')).error).toBe('42501');
  });
  it('a coach saves ids and cannot save words, colours or a mixed subject', async () => {
    await as(ana);
    expect((await run(`insert into public.coach_look(user_id,theme_id,palette_id,tone_id) values ('${ana}','theme:drawing.ink-night','palette:drawing.rose','tone:friendly')`)).error).toBe('');
    for (const bad of [`tone_id='tone:my-own-tone'`, `tone_id='Shouty and proud'`, `palette_id='#ff0000'`, `tone_id='theme:drawing.ink-night'`, `palette_id='palette:football.lime'`]) expect((await run(`update public.coach_look set ${bad} where user_id='${ana}'`)).error, bad).toMatch(/^23(503|514)$/);
  });
  it('a coach saves one of the new avatars (27 Dec 2026)', async () => { await as(ana); expect((await run(`update public.coach_look set avatar_id='avatar:m3' where user_id='${ana}'`)).error).toBe(''); expect((await run(`update public.coach_look set avatar_id='avatar:zz' where user_id='${ana}'`)).error).toBe('23503'); });
  it('a coach cannot see or change another coach, and a visitor sees no coach', async () => {
    await as(neha); expect((await run('select * from public.coach_look')).rows).toEqual([]);
    expect((await run(`insert into public.coach_look(user_id,tone_id) values ('${ana}','tone:playful')`)).error).toBe('42501');
    await as(null); expect((await run('select * from public.coach_look')).error).toBe('42501');
  });
  it('only the service role can publish picks or change what is on offer; everyone can read them', async () => {
    for (const who of [ana, null]) { await as(who);
      expect((await run(`insert into public.library_release(version,choices) values (9,'{}')`)).error).toBe('42501');
      expect((await run(`update public.library_item set offered=false`)).error).toBe('42501');
      expect((await run('select version, choices, published_at from public.library_release')).error).toBe('');
      expect((await run('select note from public.library_release')).error).toBe('42501'); }
  });
});
