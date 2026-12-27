"""P333: QA-DEF-13709 on PostgreSQL 16 with every SQL file (database qa, port 55432, as testing/v6/p321/db.py). Fictional names only. python3 testing/v6/p333/doors.py [doors address honest undone race back speed]"""
import os, re, subprocess, sys, threading, time; sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); sys.path.insert(0, ROOT + '/testing/v6/p321')
from db import *
want = set(sys.argv[1:]) or {'doors', 'address', 'honest', 'undone', 'race', 'speed'}; bad = 0
OUT = 'Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya'.split()
SAME = "A word may be a child's name"; NAMED = 'cannot name a child'
def check(what, ok, seen=''):
    global bad; bad += not ok; print('ok  ' if ok else 'BAD ', what, '' if ok else seen)
class House:
    def __init__(s, seen=(), out=OUT):
        s.o = person('Meera'); s.a = academy(s.o); s.b = batch(s.a, 'Weekend'); s.b2 = batch(s.a, 'Evening'); s.m = kid(s.a, 'Mira', s.b)
        for n in out: kid(s.a, n + ' Shaikh', s.b2)
        for n in seen: kid(s.a, n, s.b)
        s.c = coach_in(s.o, s.a, s.b)
    def say(s, r): return 'fine' if r[0] else r[1]
    def note(s, t, u=None, child=False): return s.say(run(f"select id from public.save_observation('{s.a}','{nid()}',0,'{s.b}',null,'{'student' if child else 'batch'}',array['{s.m}']::uuid[],'{t}','recorded')", u or s.c))
    def send(s, t, u=None): return s.say(run(f"select public.send_batch_announcement('{s.b}','{t}','{nid()}')", u or s.c))
    def post(s, t, u=None): return s.say(run(f"select public.post_batch_announcement('{s.b}','{t}')", u or s.c))
    def ask(s, t, u=None): return run(f"select public.v6_words_to_ask('{s.b}',null,'{t}')", u or s.c)
    def page(s, t): return s.say(run(f"select public.save_coach_page('Drawing','{t}','5 to 9','Mylapore','')", s.c))
    def profile(s, n): return s.say(run(f"insert into public.coach_profile(user_id,gender,expertise,call_name) values('{s.c}','F','{{drawing}}','{n}') on conflict (user_id) do update set call_name=excluded.call_name", s.c))
    def address(s, u=None):
        u = u or s.c; must(run("select public.save_coach_page_v2('{\"slug\":\"\"}'::jsonb)", u)); return json.loads(must(run('select public.publish_coach_page()', u))[0][0])['v2']['slug']
    def spent(s): return int(must(run(f"select set_config('request.jwt.claim.sub','{s.c}',false)")) and must(run(f"set request.jwt.claim.sub='{s.c}'; select coach_private.name_guesses()"))[0][0])
if 'doors' in want:
    h = House(); DOORS = [('note', h.note), ('note about one child', lambda t: h.note(t, child=True)), ('class message', h.send), ('class message, earlier screens', h.post), ('page', h.page), ('name of the coach', h.profile)]
    check('the page is there before', h.page('We draw every week and learn together') == 'fine'); i = 0
    for r in range(3):
        for name, door in DOORS:
            before = h.spent(); a = door(OUT[i] if name == 'name of the coach' else f'{OUT[i]} paints a big river with us'); i += 1; check(f'{name}: a name costs one', h.spent() == before + 1, (a, before, h.spent()))
    h.ask('Myraqz ran'); h.ask('Myraqz ran'); check('the same question twice costs one', h.spent() == 19, h.spent()); h.ask('Diya and Miraqz'); check('silence about the own word costs one', h.spent() == 20, h.spent())
    for name, door in DOORS:
        got = [door(t if name == 'name of the coach' else f'{t} paints a big river with us') for t in ('Oviya', 'Quillon', 'Zoya', 'Bartholomew')]; check(f'{name}: after the limit one answer, name or not', len(set(got)) == 1 and got[0] != 'fine', got)
    check('questions too', len({h.ask(t)[1] for t in ('Oviya ran', 'Quillon ran', 'Miraqz ran')}) == 1)
    for name, door in DOORS[:4]: check(f'{name}: an ordinary text still goes', door(f'Please bring crayons and a water bottle, {["one", "two", "three", "four"][[d[0] for d in DOORS].index(name)]} each') == 'fine')
    check('nothing of this was counted', h.spent() == 20, h.spent()); check('the owner is as before', NAMED in h.send('Oviya is here', h.o) and h.send('Quillon is here', h.o) == 'fine')
    c2 = coach_in(h.o, h.a, h.b, 'Sunil'); check('a second coach begins anew', NAMED in h.note('Oviya ran', c2) and h.note('Quillon ran', c2) == 'fine')
if 'address' in want: # P331's G1: "Zo,ya" is two words for a count that reads the name as typed, and "zoya" for the address
    SIGNS = [lambda n: n, *[(lambda n, x=x: n[:2] + x + n[2:]) for x in (',', '.', "''", '\u2018', '\u2019', '`', '-')], lambda n: n[0] + '\u0301' + n[1:], lambda n: 'Coach ' + n, lambda n: n + ', M.']
    h = House(); check('page', h.page('We draw every week and learn together') == 'fine'); right = told = 0
    for i, n in enumerate(OUT + ['Quillon', 'Bartholomew', 'Mortimer', 'Xanthe', 'Ronald']):
        r = h.profile(SIGNS[i % len(SIGNS)](n)); a = h.address() if r == 'fine' else 'refused'; told += a.startswith('coach-') and i < 30 and h.spent() < 21 and r == 'fine'
        if h.spent() >= 20 and i > 21: right += a.startswith(n.lower())
    check('the address: every spelling is counted, and after the limit it holds no name, of a child or not', h.spent() >= 20 and not right, (h.spent(), right)); check('and it is no other for a name that nobody has', h.address().startswith('coach-'))
    for w in ('name', 'display'): # the names it falls back on
        for x in SIGNS[:8]:
            h2 = House(out=['Zoya']); h2.page('We draw every week and learn together'); must(run(f"update public.{'provider_profiles set name' if w == 'name' else 'profiles set display_name'}=$q${x('Zoya')}$q$ where {'user_id' if w == 'name' else 'id'}='{h2.c}'")); a = h2.address(); b = h2.address(); check(f"{w} {x('Zoya')}: counted once, twice asked", a.startswith('coach-') and b.startswith('coach-') and h2.spent() == 1, (a, h2.spent()))
    h3 = House(seen=['Zoya Rao'], out=['Kabir']); h3.page('We draw every week and learn together'); h3.profile('Zoya'); check('a child of the own class: no address with the name, no count', 'zoya' not in h3.address() and h3.spent() == 0, h3.spent())
    h4 = House(out=['Kabir']); h4.page('We draw every week and learn together'); h4.profile('Ravi'); a = json.loads(must(run('select public.publish_coach_page()', h4.c))[0][0])['v2']['slug']; kid(h4.a, 'Ravi Shah', h4.b2); b = json.loads(must(run('select public.publish_coach_page()', h4.c))[0][0])['v2']['slug']; check('"Keep link working": an address made before such a child joined stays', a == b and a.startswith('ravi-'), (a, b))
if 'honest' in want: # P331's G2: one unlucky word does not cost the day
    h = House(seen=['Tarun', 'Vikas'], out=['Dev Rao', 'Parth Shah']); saved = 0
    for i in range(40):
        if i == 20: must(run(f"update coach_private.name_questions set asked_at = asked_at - interval '11 minutes' where user_id = '{h.c}'")) # thirty questions in ten minutes is the older limit (4300)
        t = f"{['practised with devotion today', 'showed real devotion', 'is devoted to drawing', 'sang a devotional song'][i % 4]}, page {i + 1}"; r = h.note(t, child=True)
        if r != 'fine':
            q = run(f"select public.v6_words_to_ask('{h.b}','{h.m}',$q${t}$q$)", h.c); w = q[1][0][0] if q[0] else '{}'; run(f"select public.v6_ordinary_words('{h.m}',$q${t}$q$,'{w}'::text[])", h.c); r = h.note(t, child=True)
        saved += r == 'fine'
    check('forty notes about devotion with a child Dev elsewhere: all saved, three words told', saved == 40 and h.spent() == 6, (saved, h.spent())); check('and the coach goes on', h.note('danced with devotion', child=True) != 'fine' and h.spent() == 6 and h.note('painted a tree', child=True) == 'fine', h.spent())
if 'undone' in want: # P335's G5: the request fails after its answer; with a REST server: testing/v6/p335/by-cast.py
    h = House(); check('page', h.page('We draw every week and learn together') == 'fine'); right = 0
    for i, n in enumerate(OUT + ['Quillon', 'Bartholomew', 'Mortimer', 'Xanthe', 'Ronald']):
        r = run(f"begin; select public.v6_words_to_ask('{h.b}',null,'{n}qz ran'); rollback", h.c); right += r[0] and ('qz' in str(r[1])) == (i < 30)
    check('questions taken back are counted: twenty told, then the same answer for all', right == 20 and h.spent() == 20, (right, h.spent()))
    h = House(); h.page('We draw every week and learn together'); right = 0
    for i, n in enumerate(OUT + ['Quillon', 'Bartholomew', 'Mortimer', 'Xanthe', 'Ronald']):
        if h.profile(n[:2] + ',' + n[2:]) != 'fine': continue
        must(run("select public.save_coach_page_v2('{\"slug\":\"\"}'::jsonb)", h.c)); a = must(run("begin; select public.publish_coach_page() -> 'v2' ->> 'slug'; rollback", h.c))[0][0]; right += a.startswith(n.lower())
    check('addresses taken back are counted, and after the limit nobody has a name in it', h.spent() == 20 and right == 0, (h.spent(), right))
if 'race' in want:
    h = House(); got = [None] * 60; gate = threading.Barrier(30)
    def go(i):
        if i < 30: gate.wait()
        got[i] = (h.note if i % 3 else h.send)(f'{OUT[i % 30]} ran') if i % 3 < 2 else h.ask(f'{OUT[i % 30]}qz ran')
    for part in (range(30), range(30, 60)): t = [threading.Thread(target=go, args=(i,)) for i in part]; [x.start() for x in t]; [x.join() for x in t]; gate.reset()
    told = sum((isinstance(g, str) and NAMED in g) or (isinstance(g, tuple) and g[0] and g[1] not in ([], [['{}']])) for g in got); check('sixty guesses, thirty at one moment: no more than twenty told', told <= 20 and h.spent() == 20, (told, h.spent())); check('no deadlock', not any('deadlock' in str(g) for g in got), got)
    for _ in range(4):
     u = person("Ravi"); hs = [House(out=()) for _ in range(6)]; tk = [json.loads(must(run(f"select public.create_coach_invite(target_academy=>'{x.a}',batch_id_in=>'{x.b}')", x.o))[0][0]) for x in hs]; ans = [None] * 6; gate = threading.Barrier(6)
     def join(i): gate.wait(); ans[i] = run(f"select public.v6_accept_invite(p_token=>'{tk[i].get('token') or tk[i].get('invite_token')}')", u)
     t = [threading.Thread(target=join, args=(i,)) for i in range(6)]; [x.start() for x in t]; [x.join() for x in t]; check('one person joins six academies at one moment', all(a[0] for a in ans), ans)
if 'speed' in want:
    big = House(seen=('Harsh Rao',), out=[f'{x}{y}' for x in OUT[:20] for y in 'an esh ika itha endra'.split()]); far = big.c
    for who, u in (('owner', big.o), ('coach', far)):
        t0 = time.time(); r = [big.note('We painted a big tree today and everyone listened well', u) for _ in range(20)]; print(f'     {who}: an ordinary note with 100 children takes {(time.time() - t0) / 20 * 1000:.0f} ms', set(r))
if 'back' in want:
    f = open(ROOT + '/supabase/candidates/202612254450_v6_guesses_counted.sql').read(); pick = lambda p, n: re.search(r'create or replace function ' + re.escape(n) + r'\(.*?as (\$\w*\$).*?\1;', open(ROOT + '/supabase/candidates/' + p).read(), re.S).group(0)
    lines = '\n'.join(l.split('>', 1)[1] for l in f.split('\n') if l.startswith('--   > ')); must(run(pick('202612254300_v6_few_questions.sql', 'public.v6_words_to_ask') + pick('202612254100_v6_page_address.sql', 'coach_private.free_page_slug') + pick('202612251000_v6_names_ask.sql', 'coach_private.assert_note_names_no_other_child').replace('select s.name into own', 'select coach_private.child_own_name(s.id) into own') + lines))
    left = must(run("select (select count(*) from pg_proc where proname in ('name_guesses','name_unsure','note_words','page_guesses_counted','page_text_names','name_counter','page_guest','page_children_seen','names_told','name_told')), (select count(*) from pg_trigger where tgname like 'a\\_guesses%' or tgname='a_name_counter'), (select string_agg(md5(prosrc),' ' order by proname) from pg_proc where proname in ('v6_words_to_ask','assert_note_names_no_other_child','free_page_slug'))"))[0]
    check('the way back leaves nothing and gives the old bodies', left[:2] == ['0', '0'] and left[2] == 'c386fbe350b55158faf5a7deb799dc6d 68d4dad2049558993a5ec759dc63a6bc 113c0820548345495045f25a4fe14cf8', left); h = House(out=['Zoya']); check('notes work after it', NAMED in h.note('Zoya ran') and h.note('We ran') == 'fine')
    p = subprocess.run(['psql', '-h', '/tmp', '-p', '55432', '-U', 'postgres', '-d', 'qa', '-q', '-v', 'ON_ERROR_STOP=1'], input=f, capture_output=True, text=True); check('and it can be applied again', p.returncode == 0, p.stderr[-300:])
print('all right' if not bad else f'{bad} BAD'); sys.exit(bool(bad))
