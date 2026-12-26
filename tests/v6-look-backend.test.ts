// The look's one database door, run against the real coach_look candidate on a disposable database: owner only, library ids only (V6-R-43).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { lookBackend } from '../src/v6/look/backend';
import { supabaseDatabase } from './support/supabaseDatabase';

const [ana, neha] = [1, 2].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
let db: PGlite;
beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  await db.exec(readFileSync('supabase/candidates/202612231000_content_library.sql', 'utf8'));
  await db.exec(`create table public.coach_profile(user_id uuid primary key, gender text, expertise text[] not null default '{}', class_name text); grant select on public.coach_profile to authenticated;
    alter table public.coach_profile enable row level security; create policy own on public.coach_profile for select to authenticated using (user_id = auth.uid());`);
  for (const [u, e] of [[ana, 'a'], [neha, 'n']]) await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.coach_profile values ($1,'F','{football,drawing}','Futsal evenings')`, [ana]);
  await db.query(`insert into public.profiles(id,display_name) values ($1,'Ana Fictional')`, [ana]);
});

// What the Supabase client sends, run as the signed-in coach.
function client(user: string) {
  const run = async (sql: string, args: unknown[] = []) => {
    await db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
    try { return { data: (await db.query<any>(sql, args)).rows, error: null }; } catch (e: any) { return { data: null, error: { code: String(e.code), message: e.message } }; }
  };
  return { from: (table: string) => ({
    select: (cols: string) => ({ limit: async () => (table === 'batches' ? { data: user === ana ? [{ name: 'Goalkeeping squad', archived_at: null }, { name: 'Old trampoline', archived_at: '2026-01-01' }] : [], error: null } : { data: null, error: { message: 'no list' } }), eq: (col: string, v: string) => ({ maybeSingle: async () => { const r = await run(`select ${cols} from public.${table} where ${col} = $1`, [v]); return { ...r, data: r.data?.[0] ?? null }; } }) }),
    upsert: (row: Record<string, unknown>, o: { onConflict: string }) => { const c = Object.keys(row); return run(`insert into public.${table}(${c}) values (${c.map((_, i) => `$${i + 1}`)}) on conflict (${o.onConflict}) do update set ${c.map(k => `${k}=excluded.${k}`)}`, Object.values(row)); },
  }) };
}

describe('the look on the coach account', () => {
  it('reads the profile in the coach’s order and no choices at first', async () => {
    expect(await lookBackend(client(ana), ana).load()).toEqual({ row: null, gender: 'F', expertise: ['football', 'drawing'], name: 'Ana Fictional', classes: ['Goalkeeping squad', 'Futsal evenings'] });
  });
  it('saves ids, one at a time or together, and reads them back', async () => {
    const b = lookBackend(client(ana), ana);
    expect(await b.save({ tone: 'friendly' })).toBe('saved');
    expect(await b.save({ theme: 'football.floodlight', palette: 'football.gold', font: 'clean', avatar: 'n2' })).toBe('saved');
    expect((await b.load()).row).toEqual({ theme: 'football.floodlight', palette: 'football.gold', avatar: 'n2', tone: 'friendly', font: 'clean' });
    expect(await b.save({ theme: null, palette: null, avatar: null, tone: null, font: null })).toBe('saved');
    expect((await b.load()).row).toEqual({ theme: null, palette: null, avatar: null, tone: null, font: null });
  });
  it('the text size saved before V6.5 is neither read nor written, and stays as it was (CHG-26, V6-R-72)', async () => {
    const b = lookBackend(client(ana), ana); await client(ana).from('coach_look').upsert({ user_id: ana, size_id: 'size:L' }, { onConflict: 'user_id' }); expect(Object.keys((await b.load()).row!)).not.toContain('textSize');
    expect(await b.save({ textSize: 'S', tone: 'friendly' } as never)).toBe('saved'); await db.exec('reset role'); expect((await db.query<{ size_id: string; tone_id: string }>('select size_id, tone_id from public.coach_look where user_id = $1', [ana])).rows).toEqual([{ size_id: 'size:L', tone_id: 'tone:friendly' }]);
  });
  it('anything that is not a library id is refused', async () => {
    const b = lookBackend(client(ana), ana);
    for (const patch of [{ tone: 'my own words' }, { theme: '#ff0000' }, { theme: 'drawing.ink-night', palette: 'football.lime' }]) expect(await b.save(patch)).toBe('refused');
  });
  it('another coach sees nothing of it and cannot write it', async () => {
    await lookBackend(client(ana), ana).save({ tone: 'professional' });
    expect((await lookBackend(client(neha), ana).load()).row).toBeNull();
    expect(await lookBackend(client(neha), ana).save({ tone: 'playful' })).not.toBe('saved');
    expect((await lookBackend(client(ana), ana).load()).row?.tone).toBe('professional');
  });
  it('a failed read or a lost connection is not an empty account', async () => {
    const down = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: 'down' } }) }) }), upsert: async () => { throw new Error('Failed to fetch'); } }) };
    await expect(lookBackend(down, ana).load()).rejects.toThrow();
    expect(await lookBackend(down, ana).save({ tone: 'playful' })).toBe('offline');
  });
});
