// Test databases are opened from a kept copy (tests/support/supabaseDatabase.ts): it must be the same as one built from the files, and never shared.
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const LOOK = `select jsonb_build_object(
  'who', (select jsonb_build_object('user', current_user, 'path', current_setting('search_path'), 'claim', current_setting('request.jwt.claim.sub', true))),
  'roles', (select jsonb_agg(jsonb_build_array(rolname, rolcanlogin, rolbypassrls, rolsuper) order by rolname) from pg_roles),
  'tables', (select jsonb_agg(jsonb_build_array(c.oid::regclass::text, c.relkind, c.relrowsecurity, c.relforcerowsecurity, c.relacl::text) order by c.oid::regclass::text) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname !~ '^pg_|^information_schema$'),
  'columns', (select jsonb_agg(jsonb_build_array(attrelid::regclass::text, attname, format_type(atttypid, atttypmod), attnotnull, attacl::text) order by attrelid::regclass::text, attnum) from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname !~ '^pg_|^information_schema$' and attnum > 0),
  'functions', (select jsonb_agg(jsonb_build_array(p.oid::regprocedure::text, md5(p.prosrc), p.prosecdef, p.proacl::text, p.proconfig::text) order by p.oid::regprocedure::text) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname !~ '^pg_|^information_schema$'),
  'policies', (select jsonb_agg(to_jsonb(p) order by p.schemaname, p.tablename, p.policyname) from pg_policies p),
  'triggers', (select jsonb_agg(pg_get_triggerdef(t.oid) order by pg_get_triggerdef(t.oid)) from pg_trigger t where not tgisinternal),
  'constraints', (select jsonb_agg(jsonb_build_array(conrelid::regclass::text, conname, pg_get_constraintdef(oid)) order by conrelid::regclass::text, conname) from pg_constraint where conrelid <> 0 and connamespace::regnamespace::text !~ '^pg_|^information_schema$'),
  'schemas', (select jsonb_agg(jsonb_build_array(nspname, nspacl::text) order by nspname) from pg_namespace where nspname !~ '^pg_')) x`;
const look = async (db: PGlite) => (await db.query<{ x: Record<string, unknown> }>(LOOK)).rows[0].x;

it('the kept copy is the database that the files build', async () => {
  const built = new PGlite(); await built.exec(readFileSync('tests/fixtures/supabase-base.sql', 'utf8'));
  for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql') && f <= '202611160014_verified_parent_connections.sql').sort()) await built.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  const copy = await supabaseDatabase(), [a, b] = [await look(built), await look(copy)];
  for (const k of Object.keys(a)) { expect(b[k], k).toEqual(a[k]); if (k !== 'who') expect((a[k] as unknown[]).length, k).toBeGreaterThan(0); }
  await built.close(); await copy.close();
});
it('each call gives a database of its own', async () => {
  const [one, two] = [await supabaseDatabase(), await supabaseDatabase()]; await one.exec('create table public.only_here (n int)');
  expect((await two.query(`select to_regclass('public.only_here') t`)).rows).toEqual([{ t: null }]); await one.close(); await two.close();
  const three = await supabaseDatabase(); expect((await three.query(`select to_regclass('public.only_here') t`)).rows).toEqual([{ t: null }]); await three.close();
});
