"""P324, V6.5 lines 2, 3 and parts of 7 (EXPECTED.md of Q321b): the page's address through the real sign-in and REST services, one connection per coach. Fictional names. Run from the repository root: python3 testing/v6/p324/address.py [part ...]
Prints "ok" or "FAIL", the row and what was seen."""
import os, re, sys, threading, urllib.parse
sys.path.insert(0, 'testing/v6/accept3'); from seed import *
GOOD = dict(p_activity='Drawing', p_about='A calm class for beginners.', p_age_group='5 - 12 years', p_area='Mylapore', p_price_note='')
G = Anon(); bad = 0
def check(row, ok, saw):
    global bad; bad += not ok; print('ok  ' if ok else 'FAIL', row, '|', str(saw)[:420], flush=True)
N = [0]
def page(tag, name, subject='drawing', call=None):
    N[0] += 1; o = coach(f'{tag}n{N[0]}', name, (subject,)); must(o.rpc('save_coach_page', **GOOD)); sql(f"update coach_profile set call_name=$q${call if call is not None else name.split(' ')[0]}$q$ where user_id='{o.id}'"); return o
pub = lambda o: o.rpc('publish_coach_page'); off = lambda o: must(o.rpc('unpublish_coach_page'))
slug = lambda o: (sql(f"select coalesce(slug,'') from coach_page_snapshots where user_id='{o.id}'") or [['']])[0][0]
def guest(ref): return [G.rpc(f, p_ref=ref) for f in ('public_coach_page_v2', 'v6_page_extra', 'public_coach_page_classes', 'coach_faq_published')]
shown = lambda ref: 'Mylapore' in str(guest(ref))
def together(all_):
    gate = threading.Barrier(len(all_)); res = [None] * len(all_)
    def go(i): gate.wait(); res[i] = pub(all_[i])
    t = [threading.Thread(target=go, args=(i,)) for i in range(len(all_))]; [x.start() for x in t]; [x.join() for x in t]; return res
SAFE = re.compile(r'^[a-z][a-z0-9-]{1,38}[a-z0-9]$')
def same():
    o = page('l2', 'Ananya Rao'); must(pub(o)); a = slug(o); check('L2-01 readable address, name and subject', a.startswith('ananya-drawing') and SAFE.match(a), a); check('L2-01 control: a guest reads the page', shown(a), a)
    off(o); g = guest(a); check('L2-02 closed page, nothing of the coach in any answer', not re.search('mylapore|ananya|calm|drawing', str(g), re.I), g)
    must(pub(o)); check('L2-03 same address, letter for letter, and open', slug(o) == a and shown(a), slug(o)); seen = set()
    for _ in range(10): off(o); must(pub(o)); seen.add(slug(o))
    must(o.rpc('save_coach_profile', p_gender='F', p_expertise=['music'], p_phone='', p_class_name='', p_lat=None, p_lng=None)); sql(f"update coach_profile set call_name='Kavya' where user_id='{o.id}'"); off(o); must(pub(o)); seen.add(slug(o)); check('L2-04 ten times off and on, then name and subject changed', seen == {a}, seen)
    n = page('l205', 'Farah Khan'); must(pub(n)); tok = must(n.rpc('get_my_coach_page'))['token']; sql(f"update coach_page_snapshots set slug=null where user_id='{n.id}'"); sql(f"update coach_pages set slug=null where user_id='{n.id}'"); check('L2-05 a page from before: its long link works', len(tok) == 64 and shown(tok), tok[:8]); must(pub(n)); check('L2-05 the next publish gives a readable address, the long link still opens while live', slug(n).startswith('farah-drawing') and shown(slug(n)) and shown(tok), slug(n))
    k = page('l206', 'Diya Sen'); must(pub(k)); a = slug(k); b = batch(k, 'Beginners'); check('L2-06 before', shown(a), a); kid(k, 'Diya Mehta', [b]); closed = not shown(a); must(pub(k)); check('L2-06 a child of that name joins: closed at once, another address without the name', closed and slug(k) != a and 'diya' not in slug(k) and shown(slug(k)), [closed, a, slug(k)])
def race():
    out = []; errs = []
    for r in range(20):
        two = [page(f'l3a{r}{x}', 'Ananya Rao') for x in 'ab']; res = together(two); out += [slug(o) for o in two]; errs += [x for x in res if x[0] >= 300 or not x[1].get('published')]
    check('L3-01 two at once, 20 rounds: 40 published, 40 addresses, no error', len(set(out)) == 40 and '' not in out and not errs and all(SAFE.match(x) for x in out), [len(set(out)), errs[:1], out[:4], out[-2:]])
def ten():
    all_ = [page(f'l3t{i}', 'Rohit Nair', 'football') for i in range(10)]; res = together(all_); out = [slug(o) for o in all_]; check('L3-02 ten coaches of one name at once', len(set(out)) == 10 and all(x[0] == 200 and x[1].get('published') for x in res), out)
def names():
    for call, sub in (('मीरा', 'drawing'), ('கவிதா', 'phonetics')): o = page('l33' + sub[0], call + ' Test', sub, call); r = pub(o); check('L3-03 name in other letters: ' + call, r[1].get('published') and SAFE.match(slug(o)), slug(o))
    for call, child in (('Meera', 'Meera Joshi'), ('Meera', 'Mira Joshi'), ('Meera', 'मीरा जोशी'), ('Zoya', 'Kabir Rao')): o = page('l34', call + ' Test', 'drawing', call); b = batch(o, 'Beginners'); kid(o, child, [b]); r = pub(o); a = slug(o); other = child in ('Mira Joshi', 'मीरा जोशी'); check(f'L3-04 coach {call}, child {child}' + (' (known limit, noted: ' + a + ')' if other else ''), r[1].get('published') and SAFE.match(a) and (other or (call.lower() in a) == (child == 'Kabir Rao')), a)
    for call in ('admin', 'api', 'null', 'Asha2', '9800012345', 'asha@example.test', 'Xavierpraveenkumar' + 'a' * 12, 'a', 'www.asha.in', "O'Neil", 'Zoë', '-- drop', 'Coach'): o = page('l35', 'Asha Test', 'drawing', call); r = pub(o); a = slug(o); check(f'L3-05 name "{call[:20]}"', r[0] == 200 and r[1].get('published') and (a == '' or SAFE.match(a)) and not re.search(r'9800|example|www|--', a), [a, r[1].get('field_errors') if isinstance(r[1], dict) else r])
def rights():
    # The app has no "delete my account" yet, so the account is taken out of the sign-in table, as an administrator would; its academy goes first.
    o = page('l36', 'Tarini Bose', 'music'); must(pub(o)); a = slug(o); sql(f"begin; delete from coach_page_snapshots where user_id='{o.id}'; delete from coach_pages where user_id='{o.id}'; delete from coach_onboarding where user_id='{o.id}'; delete from academies where id='{o.ac}'; delete from auth.users where id='{o.id}'; commit")
    gone = not sql(f"select 1 from coach_page_snapshots where user_id='{o.id}'"); n = page('l36b', 'Tarini Bose', 'music'); must(pub(n)); check('L3-06 the address of a deleted account is not given again', gone and slug(n) not in ('', a), [gone, a, slug(n)])
    w = page('l37', 'Nisha Rao'); calls = [('free_page_slug', dict(p_user=w.id)), ('give_page_address', dict(p_user=w.id)), ('page_address_held', dict(p_user=w.id, p_slug='ananya-drawing'))]
    for who in (w, G): seen = [who.rpc(f, **a_)[0] for f, a_ in calls] + [who.get('page_addresses')[0]]; check(f'L3-07 {"signed in" if who is w else "anonymous"}: functions and table refused', all(x >= 400 for x in seen), seen)
    for role in ('anon', 'authenticated', 'service_role'): r = sql(f"select has_table_privilege('{role}','coach_private.page_addresses','select'), has_function_privilege('{role}','coach_private.free_page_slug(uuid)','execute'), has_function_privilege('{role}','coach_private.give_page_address(uuid)','execute')")[0]; check(f'L3-07 rights of {role}', r == ['f', 'f', 'f'], r)
    # Ruling of P314: a page of their own is allowed; the page of the academy they only work in must stay the owner's.
    must(pub(w)); own = slug(w); before = guest(own); own_batch = batch(w, 'Squad'); weekly(w, own_batch, [3], '17:00'); sql(f"update batches set show_on_page=true where id='{own_batch}'"); must(pub(w)); before = str(guest(own))
    for who, x in (('coach', invited(w, 'l113c', 'Imran Ali', own_batch)), ('administrator', invited(w, 'l113a', 'Anita Roy', own_batch, True))):
        r = [x.rpc('unpublish_coach_page')[0], x.rpc('save_coach_page', **{**GOOD, 'p_area': 'Hijacked'})[0], x.rpc('publish_coach_page')[0], http('PATCH', f'/rest/v1/batches?id=eq.{own_batch}', x.tok, {'show_on_page': False})[0], http('PATCH', f'/rest/v1/coach_pages?user_id=eq.{w.id}', x.tok, {'area': 'Hijacked'})[0], http('DELETE', f'/rest/v1/coach_page_snapshots?user_id=eq.{w.id}', x.tok)[0]]
        now = str(guest(own)); mine = str(guest(slug(x))); check(f'F1-13 {who}: the owner\'s page is the same after all they can call', now == before and slug(w) == own and slug(x) != own, r); check(f'F1-13 {who}: their own page shows no class of the academy', 'Squad' not in mine, mine[:300]); x.rpc('unpublish_coach_page')
def private():
    o = page('l71', 'Sana Iyer'); bs = [batch(o, n) for n in ('Rohan special', 'Call 9876543210', 'Beginners')]; sql(f"update batches set show_on_page=true where academy_id='{o.ac}'"); [weekly(o, b, [2, 4], '16:00') for b in bs]; [kid(o, n, bs[:1]) for n in ('Rohan Mehta', 'Kabir Rao', 'Meena Shah')]; r = must(pub(o)); g = str(guest(slug(o)) + [G.rpc('public_coach_page', page_token=slug(o))]); check('L7-01 no child, number or e-mail in the address or any public answer', r['published'] and not re.search('rohan|kabir|mehta|9876543210|9800000001|example.test', slug(o) + g, re.I), g[:900])
    for n in ('Kabir', 'Meena', 'Rohan'): x = batch(o, n); sql(f"update batches set show_on_page=true where id='{x}'"); weekly(o, x, [6], '10:00')
    must(pub(o)); g = str(guest(slug(o))); print('     L7-03 classes named after children:', re.sub(r'\s+', ' ', g)[:1500]); check('L7-03 no name of a child', not re.search('kabir|meena|rohan', g, re.I), '')
PARTS = dict(same=same, race=race, ten=ten, names=names, rights=rights, private=private)
for p in sys.argv[1:] or PARTS: 
    try: PARTS[p]()
    except Exception as e: check(p + ' broke off', False, repr(e))
print(bad, 'failed'); sys.exit(1 if bad else 0)
