"""P326, K-01 to K-08 of Q326d-v65-follow: "Keep link working" through the real sign-in and REST services on a throwaway database with 202612254120. From the repository root: python3 testing/v6/p326/ownname.py"""
import random, re, subprocess, sys, threading
sys.path.insert(0, 'testing/v6/accept3'); from seed import *
GOOD = dict(p_activity='Drawing', p_about='A calm class for beginners.', p_age_group='5 - 12 years', p_area='Mylapore', p_price_note='')
G = Anon(); bad = 0; N = [0]; TYPED = 'diya-at-home-' + ''.join(random.choice('bcdfghjk') for _ in range(5))
def check(row, ok, saw):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', row, '|', str(saw)[:300], flush=True)
def page(name='Diya Sen', **more):
    N[0] += 1; o = coach(f'k{N[0]}', name, ('drawing',)); must(o.rpc('save_coach_page', **{**GOOD, **more})); sql(f"update coach_profile set call_name=$q${name.split(' ')[0]}$q$ where user_id='{o.id}'"); o.b = batch(o, 'Beginners'); return o
pub = lambda o: must(o.rpc('publish_coach_page')); off = lambda o: must(o.rpc('unpublish_coach_page'))
slug = lambda o: (sql(f"select coalesce(slug,'') from coach_page_snapshots where user_id='{o.id}'") or [['']])[0][0]
answer = lambda ref: str(G.rpc('public_coach_page_v2', p_ref=ref)); shown = lambda ref: bool(ref) and 'Drawing' in answer(ref)
made = lambda o: must(o.rpc('get_my_coach_page')).get('address_made')
o = page(); pub(o); a = slug(o); check('K-01 before', a.startswith('diya-drawing') and shown(a) and made(o) is True, [a, made(o)])
kid(o, 'Diya Mehta', [o.b]); check('K-01 a child Diya joins: same address, open', slug(o) == a and shown(a) and made(o) is True, [slug(o), made(o)]); check('K-01 nothing noted as taken out', must(o.rpc('get_my_coach_page'))['removed'] == [], must(o.rpc('get_my_coach_page'))['removed'])
pub(o); check('K-01 published again', slug(o) == a and shown(a), slug(o)); off(o); shut = not shown(a); pub(o); check('K-01 off (closed) and on', shut and slug(o) == a and shown(a), [shut, slug(o)])
o = page(); pub(o); a = slug(o); k = kid(o, 'Kabir Rao', [o.b]); r = http('PATCH', f'/rest/v1/students?id=eq.{k}', o.tok, {'name': 'Diya Rao'}); now = sql(f"select name from students where id='{k}'")[0][0]
if now != 'Diya Rao': sql(f"update students set name='Diya Rao' where id='{k}'"); now = sql(f"select name from students where id='{k}'")[0][0] + ' (by SQL)'
check('K-02 a child is renamed to Diya', slug(o) == a and shown(a), [r[0], now, slug(o)])
o = page(); pub(o); a = slug(o); kid(o, 'Mehul Diya', [o.b]); check('K-02 a child whose last name is Diya', slug(o) == a and shown(a), slug(o))
o = page(); pub(o); a = slug(o); off(o); kid(o, 'Diya Mehta', [o.b]); pub(o); check('K-02 joins while the page is off', slug(o) == a and shown(a), [a, slug(o)])
ok = []
for i in range(8):
    o = page(); pub(o); a = slug(o); off(o); g = threading.Barrier(2); t = [threading.Thread(target=lambda: (g.wait(), pub(o))), threading.Thread(target=lambda: (g.wait(), kid(o, 'Diya Mehta', [o.b])))]; [x.start() for x in t]; [x.join() for x in t]; ok.append(slug(o) == a and shown(a))
check('K-02 in the same moment as Publish, 8 times', all(ok), ok)
o = page(); kid(o, 'Diya Mehta', [o.b]); pub(o); check('K-04 the child was there first', shown(slug(o)) and 'diya' not in slug(o) and not made(o), [slug(o), made(o)])
o = page(); pub(o); a = slug(o); sql(f"update coach_private.page_addresses set made=false where user_id='{o.id}'"); kid(o, 'Diya Mehta', [o.b]); check('K-05 given before the file: closed', not shown(a), slug(o)); pub(o); check('K-05 then another address without the name', 'diya' not in slug(o) and shown(slug(o)), slug(o))
o = page(); fns = [x[0] for x in sql("select p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'save_coach_page%'")]
r = o.rpc('save_coach_page_v2', p_slug=TYPED, p_experience='', p_qualifications='', p_philosophy='', p_teaching_modes=['offline'], p_programmes=[], p_contact_channels=[]); 
if r[0] >= 300: sql(f"update coach_pages set slug='{TYPED}' where user_id='{o.id}'")
pub(o); a = slug(o); was = shown(a); kid(o, 'Diya Mehta', [o.b]); check('K-05 an address the coach typed: closed', a == TYPED and was and not shown(a) and not made(o), [r[0], str(r[1])[:90] if r[0] >= 300 else 'typed', a, fns])
text = lambda o: sql(f"select '[' || about || ']' from coach_page_snapshots where user_id='{o.id}'")[0][0] # guests' answers never carry this text in V6, so the public copy is read
o = page(p_about='Tara loves this calm class.'); pub(o); a = slug(o); had = 'loves this' in text(o); kid(o, 'Tara Mehta', [o.b]); kid(o, 'Diya Mehta', [o.b]); check('K-06 a text that names the child is taken out, the address stays', had and shown(a) and slug(o) == a and text(o) == '[]', [had, a, text(o), [x['field'] for x in must(o.rpc('get_my_coach_page'))['removed']]])
o = page(); pub(o); a = slug(o)
for who, x in (('signed in', page('Nisha Rao')), ('anonymous', G)): seen = [x.rpc('page_address_made', p_user=o.id, p_slug=a)[0], x.get('page_addresses')[0]]; check(f'K-07 {who}: refused', all(s >= 400 for s in seen), seen)
for role in ('anon', 'authenticated', 'service_role'): r = sql(f"select has_function_privilege('{role}','coach_private.page_address_made(uuid,text)','execute'), has_table_privilege('{role}','coach_private.page_addresses','update')")[0]; check(f'K-07 rights of {role}', r == ['f', 'f'], r)
n = page(); sql(f"update coach_pages set slug='{a}-x' where user_id='{n.id}'"); r = subprocess.run(['psql', '-h', '/tmp', '-p', '55432', '-U', 'postgres', '-c', f"update coach_pages set slug='{a}' where user_id='{n.id}'"], capture_output=True, text=True); sql(f"update coach_pages set slug=null where user_id='{n.id}'"); pub(n); check('K-07 another coach never has that address', slug(n) not in ('', a) and shown(slug(n)), [slug(n), r.stderr[:80]])
f = 'supabase/candidates/202612254120_v6_page_own_name_stays.sql'; before = sql("select md5(string_agg(address_hash::text || user_id || made, ',' order by address_hash)) from coach_private.page_addresses"); r = subprocess.run(['psql', '-h', '/tmp', '-p', '55432', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-q', '-f', f], capture_output=True, text=True); check('K-08 the file again: no error, no mark changed', r.returncode == 0 and before == sql("select md5(string_agg(address_hash::text || user_id || made, ',' order by address_hash)) from coach_private.page_addresses"), r.stderr[:160] or 'clean')
print(bad, 'failed'); sys.exit(1 if bad else 0)
