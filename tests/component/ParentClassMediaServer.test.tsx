// @vitest-environment happy-dom
// QA-DEF-13749: "when the server says no, no photo stays". The open photo against the real rules of the database (row security on class_media and storage.objects, PGlite), with a stand-in for the file storage:
// it gives a link only when storage.objects shows the file to this parent, and hands out the picture only while the link lives. What a real storage service does with its own cache is not shown here. Fictional data only.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { ClassMedia } from '../../src/parent/ClassMedia';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [coach, parent, academy, student, batch, session, note, family, child, media] = [1, 2, 11, 21, 31, 41, 51, 61, 71, 81].map(id);
let db: PGlite, link = '', root: Root, host: HTMLElement, online = true, links = 0;
const as = (who: string) => db.exec(`reset role; set request.jwt.claim.sub='${who}'; set role authenticated`), one = async (q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as string;
/** What the parent's phone asks, answered by the database as this parent. */
const client = {
  from: (table: string) => ({ select: (columns: string) => ({ eq: (column: string, value: string) => ({ maybeSingle: async () => { if (!online) return { data: null, error: { message: 'Failed to fetch' } }; try { await as(parent); return { data: (await db.query(`select ${columns} from public.${table} where ${column} = $1`, [value])).rows[0] ?? null, error: null }; } catch (e) { return { data: null, error: { code: (e as { code: string }).code, message: (e as Error).message } }; } } }) }) }),
  storage: { from: (bucket: string) => ({ createSignedUrl: async (path: string, seconds: number) => { if (!online) return { data: null, error: { message: 'Failed to fetch' } }; await as(parent); return await one('select id from storage.objects where bucket_id = $1 and name = $2', [bucket, path]) ? { data: { signedUrl: `https://files.example.test/${path}?token=${++links}&for=${seconds}` }, error: null } : { data: null, error: { statusCode: '404', message: 'Object not found' } }; } }) },
};
beforeAll(async () => {
  db = new PGlite(); const base = readFileSync('tests/fixtures/supabase-base.sql', 'utf8'); await db.exec(base);
  for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql') && f <= '202611150010_vision_monthly_limit.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8')); await db.exec(readFileSync('supabase/update_011_013.sql', 'utf8'));
  await db.exec(`insert into auth.users(id) values ('${coach}'),('${parent}'); insert into public.academies(id,owner_id,name) values ('${academy}','${coach}','Fictional academy'); insert into public.students(id,academy_id,name) values ('${student}','${academy}','Fictional Ria');
    insert into public.batches(id,academy_id,name) values ('${batch}','${academy}','Art'); insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${student}','${batch}','2020-01-01'); insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ('${session}','${academy}','${batch}','2026-11-16T10:00Z','2026-11-16T11:00Z');
    insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values ('${note}','${academy}','${batch}','${session}','${coach}','Fictional update','recorded',1,now()); insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) values ('${academy}','${note}','${batch}','${student}');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fictional family'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Fictional Ria')`);
  await as(coach); await db.query(`select public.record_coach_media_consent($1,$2,'Guardian','Written permission',true,true,true)`, [academy, student]);
  const path = await one(`select public.prepare_class_media($1,$2,$3,$4::uuid[],'photo','image/jpeg',1024)`, [academy, session, media, [student]]); await db.query(`insert into storage.objects(bucket_id,name,metadata) values ('parentplus-class-media',$1,'{"size":1024,"mimetype":"image/jpeg"}')`, [path]); await db.query('select public.finish_class_media($1,$2)', [academy, media]);
  await db.query('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [academy, note, id(91), [student], [media]]); const code = await one('select public.issue_parent_link_invite($1,$2)', [academy, student]); await as(parent); link = await one('select public.claim_parent_link($1,$2)', [code, child]);
}, 60_000);
afterAll(async () => { await db?.close(); });
const allow = async (yes: boolean) => { await as(parent); await db.query('select public.parent_media_permission($1,$2,$2,$2)', [link, yes]); };
const settle = async () => { for (let i = 0; i < 40; i++) await act(async () => { await vi.advanceTimersByTimeAsync(0); await new Promise<void>(r => setImmediate(r)); }); }, pass = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await settle(); };
const pic = () => host.querySelector('img'), said = () => host.querySelector('[role=alert]')?.textContent ?? '', tap = async () => { await act(async () => { (host.querySelector('[role=button]') as HTMLElement).click(); }); await settle(); }, back = async () => { await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await settle(); };
beforeEach(async () => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] }); online = true; await db.exec('reset role; begin'); await allow(true); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => { root.render(<ClassMedia ids={[media]} busy={false} client={client as never} />); }); await settle(); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); await db.exec('rollback; reset role'); });
const NO = 'This photo is no longer shared with you.';

it('allowed: the photo opens over a short link, and stays while it is allowed', async () => { await tap(); expect(pic()?.getAttribute('src')).toMatch(/^https:\/\/files\.example\.test\/.*for=10$/); await pass(90_000); expect(pic()).toBeTruthy(); expect(said()).toBe(''); });
it('withdrawn on another phone: gone within half a minute, and a new tap brings nothing back', async () => { await tap(); expect(pic()).toBeTruthy(); await allow(false); await pass(30_000); expect(pic()).toBeNull(); expect(said()).toBe(NO); await tap(); expect(pic()).toBeNull(); expect(said()).toBe('This photo or video is no longer shared with you.'); });
it('withdrawn, and the parent taps again at once: gone', async () => { await tap(); await allow(false); await tap(); expect(pic()).toBeNull(); });
it('the coach withdraws it, or the child leaves the coach: gone when the parent comes back to the app', async () => { await tap(); await as(parent); await db.query('select public.disconnect_parent_link($1)', [link]); await back(); expect(pic()).toBeNull(); expect(said()).toBe(NO); });
it('no line: it stays, and goes as soon as the server can say no', async () => { await tap(); await allow(false); online = false; await pass(60_000); expect(pic()).toBeTruthy(); online = true; await pass(30_000); expect(pic()).toBeNull(); });
it('the server refuses the question itself (no right any more): that is a no as well', async () => { await tap(); await db.exec('reset role; revoke select on public.class_media from authenticated'); await pass(30_000); expect(pic()).toBeNull(); expect(said()).toBe(NO); });
