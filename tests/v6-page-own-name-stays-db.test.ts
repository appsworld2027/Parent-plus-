// V6-R-71, founder, 26 Dec 2026 ("Keep link working"): an address the server made from the coach's own name stays open when a child of that first name joins later.
// supabase/candidates/202612254120_v6_page_own_name_stays.sql on a DISPOSABLE in-memory database. Fictional names only. OWN_NAME_RED=1 runs it without the file.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { linkOf } from '../src/coachpage/pageV2';
import { namesDatabase } from './support/namesDatabase';

const FILE = '202612254120_v6_page_own_name_stays', RED = process.env.OWN_NAME_RED === '1', file = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, ABOUT = 'Fictional classes for young children, taught my way.';
let db: PGlite, next = 9000, before: unknown[], early: Made;
type Made = { user: string; academy: string };
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
const one = async <T = any>(q: string, p: unknown[] = []) => Object.values((await db.query<Record<string, unknown>>(q, p)).rows[0] ?? {})[0] as T;
async function coach(call: string, subject = 'drawing', kids: string[] = []): Promise<Made> {
  const user = id(next++), academy = id(next++); await db.exec('reset role');
  await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [user, `c${next}@example.test`]);
  await db.query('insert into public.profiles(id,display_name) values ($1,$2) on conflict (id) do update set display_name = excluded.display_name', [user, 'अनन्या राव']);
  await db.query('insert into public.academies(id,owner_id,name) values ($1,$2,$3)', [academy, user, 'Fictional House']);
  await db.exec('set session_replication_role = replica'); await db.query('insert into public.coach_profile(user_id,expertise,call_name,confirmed_at) values ($1,$2,$3,now())', [user, [subject], call]); await db.exec('set session_replication_role = origin');
  for (const k of kids) await child(academy, k);
  await as(user); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Weekend fun', ABOUT, '4 to 7', 'Fictional Area', '']); return { user, academy };
}
const child = async (academy: string, name: string) => { await db.exec('reset role'); await db.query('insert into public.students(id,academy_id,name) values ($1,$2,$3)', [id(next++), academy, name]); };
const mine = async (c: Made) => { await as(c.user); return one('select public.get_my_coach_page()'); };
const publish = async (c: Made) => { await as(c.user); const r = await one('select public.publish_coach_page()'); expect(r.published, JSON.stringify(r.field_errors)).not.toBe(false); return r.v2.slug as string; };
const type = async (c: Made, more: object) => { await as(c.user); await one('select public.save_coach_page_v2($1::jsonb)', [JSON.stringify(more)]); };
const off = async (c: Made) => { await as(c.user); await one('select public.unpublish_coach_page()'); };
/** Every door for a visitor: the page, the extra facts, the answers, an enquiry, a visit. */
const doors = async (ref: string) => { await as(null); const r = [(await one('select public.public_coach_page_v2($1)', [ref]))?.slug ?? null, !!(await one('select public.v6_page_extra($1)', [ref])), !!(await one('select public.get_shared_coach_faq_by_ref($1)', [ref])), await one("select public.submit_page_enquiry($1,'Fictional Priya',6,'9876543210','Hello')", [ref])]; await db.exec('reset role'); return r; };
const OPEN = (slug: string) => [slug, true, true, true], SHUT = [null, false, false, false];
const FUNCTIONS = ['publish_coach_page', 'recheck_published_page', 'get_my_coach_page', 'give_page_address', 'free_page_slug', 'save_coach_page_v2', 'unpublish_coach_page'];
const rights = async () => (await db.query(`select p.oid::regprocedure::text f, p.proacl::text a, p.prosecdef d, p.provolatile v, p.proconfig::text c from pg_proc p where p.proname = any($1) order by 1`, [FUNCTIONS])).rows;

beforeAll(async () => {
  ({ db } = await namesDatabase(['202612231997_v6_names_and_class_words', '202612232010_v6_publish_leaves_old_text_out', '202612232140_v6_enquiry_limits', '202612252400_v6_old_text_answers_nobody', '202612252800_v6_page_called', '202612254100_v6_page_address']));
  early = await coach('Zubin'); await publish(early); // between the two files
  await db.exec('reset role'); before = await rights(); if (!RED) { await db.exec(file(FILE)); await db.exec(file(FILE)); } // twice: re-runnable
}, 240_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role; reset request.jwt.claim.sub'); });

describe('an address the server made from the coach’s own name', () => {
  it.each(['Ananya Rao', 'Ananya', 'Riya Ananya'])('stays open at every door when %s joins later, also after publishing again and after Unpublish and Publish', async kid => {
    const c = await coach('Ananya'); expect(await publish(c)).toBe('ananya-drawing'); await child(c.academy, kid);
    expect(await doors('ananya-drawing')).toEqual(OPEN('ananya-drawing')); expect((await mine(c)).removed).toEqual([]);
    expect(await publish(c)).toBe('ananya-drawing'); await off(c); expect(await doors('ananya-drawing')).toEqual(SHUT); expect(await publish(c)).toBe('ananya-drawing'); expect(await doors('ananya-drawing')).toEqual(OPEN('ananya-drawing'));
  });
  it('stays when the child joins while the page is off, or is renamed to that name', async () => {
    const c = await coach('Ananya', 'drawing', ['Kabir']); await publish(c); await off(c); await child(c.academy, 'Ananya Rao'); expect(await publish(c)).toBe('ananya-drawing');
    const d = await coach('Rohan', 'chess', ['Kabir']); await publish(d); await db.exec('reset role'); await db.query(`update public.students set name = 'Rohan Das' where academy_id = $1`, [d.academy]); expect((await doors('rohan-chess'))[0]).toBe('rohan-chess');
  });
  it('is told to the coach’s app, which then keeps using it instead of the 64-character link', async () => {
    const c = await coach('Ananya'); expect((await mine(c)).address_made).toBe(false); await publish(c); await child(c.academy, 'Ananya Rao'); const m = await mine(c); expect(m.address_made).toBe(true);
    const names = ['Ananya Rao']; expect(linkOf('https://app.example.test', m.published.slug, m.token, m.address_made ? [] : names)).toBe('https://app.example.test/c/ananya-drawing');
    await off(c); expect((await mine(c)).address_made).toBe(true);
  });
  it('the numbered one stays too', async () => { await publish(await coach('Ananya')); const c = await coach('Ananya'); expect(await publish(c)).toBe('ananya-drawing-2'); await child(c.academy, 'Ananya Rao'); expect(await doors('ananya-drawing-2')).toEqual(OPEN('ananya-drawing-2')); });
});
describe('everything else is as strict as before', () => {
  it('one the coach typed closes at once, also when it is the coach’s own name, and the next publish gives another', async () => {
    const c = await coach('Ananya'); await type(c, { slug: 'ananya-studio' }); await publish(c); expect((await mine(c)).address_made).toBe(false); await child(c.academy, 'Ananya Rao'); expect(await doors('ananya-studio')).toEqual(SHUT); expect(await publish(c)).toMatch(/^coach-drawing-/);
  });
  it('one typed first and made by the server never becomes one that stays', async () => {
    const c = await coach('Ananya'); await type(c, { slug: 'ananya-drawing' }); await publish(c); await type(c, { slug: '' }); expect(await publish(c)).toBe('ananya-drawing'); await child(c.academy, 'Ananya Rao'); expect(await doors('ananya-drawing')).toEqual(SHUT);
  });
  it('a new address never names a child who is on the list already', async () => { const c = await coach('Ananya', 'drawing', ['Ananya Rao']); expect(await publish(c)).toMatch(/^coach-drawing-/); });
  it('one made without the coach’s name (letters) closes when a child has the subject’s name', async () => {
    const c = await coach('अनन्या', 'chess'), slug = await publish(c); expect(slug).toMatch(/^coach-chess-/); expect((await mine(c)).address_made).toBe(false); await child(c.academy, 'Chess Das'); expect(await doors(slug)).toEqual(SHUT);
  });
  it('one given before this file is treated as typed', async () => { expect((await mine(early)).address_made).toBe(false); await child(early.academy, 'Zubin Shah'); expect(await doors('zubin-drawing')).toEqual(SHUT); });
  it('the other words of the page are still taken off, and the address stays', async () => {
    const c = await coach('Ananya'); await type(c, { slug: '', experience: 'Ananya has taught for years', qualifications: 'Diploma in painting' }); await publish(c); await child(c.academy, 'Ananya Rao');
    const m = await mine(c); expect(m.removed.map((r: any) => r.field)).toEqual(['experience']); expect(m.published).toMatchObject({ slug: 'ananya-drawing', experience: '', qualifications: 'Diploma in painting' });
    expect(await publish(c)).toBe('ananya-drawing'); expect((await mine(c)).published).toMatchObject({ experience: '', qualifications: 'Diploma in painting' });
  });
  it('a child’s name in the page’s own words still takes the page down', async () => {
    const c = await coach('Ananya'); await as(c.user); await db.query('select public.save_coach_page($1,$2,$3,$4,$5)', ['Kabir club', ABOUT, '4 to 7', 'Fictional Area', '']); await publish(c); await child(c.academy, 'Kabir Shah'); expect(await doors('ananya-drawing')).toEqual(SHUT); expect((await mine(c)).status).toBe('off');
  });
  it('nobody else gets it, and another coach’s address is never told as made', async () => {
    const a = await coach('Ananya'); await publish(a); const b = await coach('Ananya'); await db.exec('reset role'); expect(await one('select coach_private.page_address_made($1, $2)', [b.user, 'ananya-drawing'])).toBe(false); expect(await publish(b)).toBe('ananya-drawing-2');
  });
});
describe('the file', () => {
  it('changes no right, and nobody signed in or not reaches the new function', async () => {
    await db.exec('reset role'); expect(await rights()).toEqual(before); expect((await db.query(`select p.prosecdef d, p.proconfig::text c, p.proacl::text a from pg_proc p where p.oid = 'coach_private.page_address_made(uuid,text)'::regprocedure`)).rows).toEqual([{ d: true, c: '{"search_path=\\"\\""}', a: '{postgres=X/postgres}' }]);
  });
  it('is plain ASCII, stops on a function it does not know, and 4100 cannot run over it', async () => {
    expect(file(FILE)).toMatch(/^[\x0a\x20-\x7e]*$/); const tries = async (sql: string) => { await db.exec('savepoint s'); try { await db.exec(sql); return ''; } catch (e) { return (e as Error).message; } finally { await db.exec('rollback to savepoint s'); } };
    await db.exec('reset role'); expect(await tries(file('202612254100_v6_page_address'))).toMatch(/Nothing applied/);
    await db.exec(`create or replace function coach_private.recheck_published_page(owner uuid, tokens text[]) returns integer language sql security definer set search_path = '' as $$ select 0 $$`); expect(await tries(file(FILE))).toMatch(/recheck_published_page/);
  });
  it('the way back works: as strict as 4100 again, and addresses stay', async () => {
    const c = await coach('Ananya'); await publish(c); await db.exec('reset role'); const block = (f: string, from: string, to: string) => { const s = file(f), i = s.indexOf(from); return s.slice(i, s.indexOf(to, i) + to.length); };
    await db.exec(block('202612141829_coach_page_v2_b', 'create or replace function coach_private.recheck_published_page', 'end $$;')); await db.exec(block('202612161050_fb16_page_venue', 'create or replace function public.get_my_coach_page', 'end $$;'));
    await db.exec(block('202612254100_v6_page_address', 'create or replace function public.publish_coach_page', 'end $f$;')); await db.exec(block('202612254100_v6_page_address', 'create or replace function coach_private.give_page_address', 'end $f$;'));
    await db.exec(file(FILE).split('\n').filter(l => l.startsWith('--   > ')).map(l => l.slice(7)).join('\n')); expect((await doors('ananya-drawing'))[0]).toBe('ananya-drawing'); await child(c.academy, 'Ananya Rao'); expect(await doors('ananya-drawing')).toEqual(SHUT);
    await db.exec('reset role'); await db.exec(file('202612254100_v6_page_address')); expect(await rights()).toEqual(before);
  });
});
