// W3.0 transport safety (P125, 14 Dec 2026): the dev database is reached only by pasting SQL as text (Supabase MCP apply_migration).
// Every L5 candidate must be ASCII, at most ~20 KB, with short lines, and must RAISE (rolling back) if a single character was changed
// in transit. Disposable in-memory database (PGlite) only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { nameKey } from '../../src/coachpage/validate';
import { l5Candidates } from './coachpage-candidates';

const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const read = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
async function fresh(): Promise<PGlite> { const db = await supabaseDatabase(); for (const f of BASE) await db.exec(read(f)); await db.exec('reset role'); return db; }
async function applyAll(db: PGlite, files: string[], mutate?: (f: string, sql: string) => string) { for (const f of files) await db.exec(mutate ? mutate(f, read(f)) : read(f)); }

describe('every L5 candidate can be pasted as text safely', () => {
  const files = l5Candidates();
  it('the parts are 1825 _01.._NN, then 1826 a, b and c, then 1827', () => {
    expect(files[0]).toBe('202612141825_unicode_name_data_01');
    expect(files.filter(f => f.startsWith('202612141825_')).length).toBeGreaterThanOrEqual(4);
    expect(files.slice(-4)).toEqual(['202612141826_coach_page_snapshot_a', '202612141826_coach_page_snapshot_b', '202612141826_coach_page_snapshot_c', '202612141827_shared_page_batch_labels']);
  });
  for (const f of l5Candidates()) it(`${f}: ASCII only, at most 20 KB, no line over 2,000 characters, ends with a self-check`, () => {
    const sql = read(f);
    expect(sql.match(/[^\x00-\x7f]/g) ?? []).toEqual([]);
    expect(Buffer.byteLength(sql)).toBeLessThanOrEqual(20480);
    expect(Math.max(...sql.split('\n').map(l => l.length))).toBeLessThanOrEqual(2000);
    expect(sql).toMatch(/do \$chk\$ begin[\s\S]*raise exception[\s\S]*end \$chk\$;\s*commit;\s*$/);
  });
});

describe('applied in order, the parts rebuild the same data and functions', () => {
  it('applies cleanly and the name key matches the client', async () => {
    const db = await fresh(); await applyAll(db, l5Candidates());
    const texts = ['Kab\ufe0fir', '\u13e6abir', '\u1d0b\u1d00\u0299\u026a\u0280', 'K\u00e1bir', 'Call \u0aef\u0aee'];
    const srv = (await db.query<{ k: string }>('select coach_private.name_key(t) k from unnest($1::text[]) with ordinality u(t, i) order by i', [texts])).rows.map(r => r.k);
    expect(srv).toEqual(texts.map(nameKey)); await db.close();
  }, 120000);
});

describe('a one-character change in transit makes that part RAISE and roll back', () => {
  it('a changed character in a 1825 data part', async () => {
    const db = await fresh(); const files = l5Candidates(); const target = files[1];
    const mutate = (f: string, sql: string) => (f === target ? sql.replace(/U&'\\0(\w)/, (m, d) => `U&'\\0${d === 'A' ? 'B' : 'A'}`) : sql);
    expect(mutate(target, read(target))).not.toBe(read(target));
    await applyAll(db, files.slice(0, 1));
    await expect(db.exec(mutate(target, read(target)))).rejects.toThrow(/md5 mismatch/);
    await db.exec('rollback'); // what the migration runner does on an error
    expect((await db.query<{ n: number }>('select count(*)::int n from coach_private.unicode_data')).rows[0].n).toBe(0); await db.close();
  }, 120000);
  it('a changed character in a 1826 function body', async () => {
    const db = await fresh(); const files = l5Candidates(); const target = '202612141826_coach_page_snapshot_b';
    const mutate = (f: string, sql: string) => (f === target ? sql.replace('\\ydiscord\\y', '\\ydiscorb\\y') : sql);
    expect(mutate(target, read(target))).not.toBe(read(target));
    await applyAll(db, files.filter(f => f < target));
    await expect(db.exec(mutate(target, read(target)))).rejects.toThrow(/differs from the reviewed file/);
    await db.exec('rollback');
    expect((await db.query<{ n: number }>(`select count(*)::int n from pg_proc where proname = 'public_text_error'`)).rows[0].n).toBe(0); await db.close();
  }, 120000);
});
