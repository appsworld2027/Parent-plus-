// "Publish adds every class the coach has not left off" needs to know which were left off (candidate 202612232000, disposable database only).
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const [ana, neha, ira] = [1, 2, 3].map(n => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`);
const sql = () => readFileSync('supabase/candidates/202612232000_v6_batch_left_off.sql', 'utf8');
let db: PGlite;
const rows = async () => (await db.query<{ name: string; show_on_page: boolean; page_left_off: boolean }>('select name, show_on_page, page_left_off from public.batches order by name')).rows.map(r => `${r.name}:${r.show_on_page ? 'on' : 'off'}${r.page_left_off ? ':left' : ''}`);

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec('reset role');
  // The column the class page added (202612141829); the rest of that candidate is not needed here.
  await db.exec('alter table public.batches add column show_on_page boolean not null default false');
  for (const [i, u] of [ana, neha].entries()) {
    await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${i}@example.test`]);
    const a = (await db.query<{ id: string }>("insert into public.academies(owner_id,name) values ($1,'Fictional Studio') returning id", [u])).rows[0].id;
    for (const [name, on] of i ? [['neha-1', false]] as const : [['ana-shown', true], ['ana-hidden', false]] as const) await db.query('insert into public.batches(academy_id,name,show_on_page) values ($1,$2,$3)', [a, name, on]);
  }
  // Ira's only class ever shown has since been archived: that is not a choice about the others.
  await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [ira, 'ira@example.test']);
  const a = (await db.query<{ id: string }>("insert into public.academies(owner_id,name) values ($1,'Fictional Studio') returning id", [ira])).rows[0].id;
  await db.query("insert into public.batches(academy_id,name,show_on_page,archived_at) values ($1,'ira-old',true,now()), ($1,'ira-new',false,null)", [a]);
  await db.exec(sql()); await db.exec(sql()); // twice: re-runnable
});

describe('classes left off the public page', () => {
  it('where a coach had already chosen some, the others count as left off; where none was chosen, none does', async () => {
    expect(await rows()).toEqual(['ana-hidden:off:left', 'ana-shown:on', 'ira-new:off', 'ira-old:on', 'neha-1:off']);
  });
  it('turning a class off records it, turning it on clears it, and a new class is not left off', async () => {
    await db.exec("update public.batches set show_on_page = false where name = 'ana-shown'");
    await db.exec("update public.batches set show_on_page = true where name = 'ana-hidden'");
    await db.exec("insert into public.batches(academy_id,name) select academy_id, 'ana-new' from public.batches where name = 'ana-shown'");
    expect(await rows()).toEqual(['ana-hidden:on', 'ana-new:off', 'ana-shown:off:left', 'ira-new:off', 'ira-old:on', 'neha-1:off']);
  });
  it('saving seats for a class that was never shown is not leaving it off, and running the file again changes nothing', async () => {
    await db.exec("update public.batches set show_on_page = false where name = 'neha-1'");
    await db.exec(sql());
    expect(await rows()).toEqual(['ana-hidden:on', 'ana-new:off', 'ana-shown:off:left', 'ira-new:off', 'ira-old:on', 'neha-1:off']);
  });
});
