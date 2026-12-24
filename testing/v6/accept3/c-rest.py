"""P303 tester C, by REST: V6-R-11 search, V6-R-24 approval, V6-R-25 two of one name, V6-R-26 names. Local services, fictional data. Written before the first run."""
from seed import *
import re
from concurrent.futures import ThreadPoolExecutor
LOG = os.environ.get('A3_OUT', '/tmp') + '/c-rest.log'; open(LOG, 'w').close(); BAD = []
def check(i, ok, saw):
    l = f"{'ok  ' if ok else 'FAIL'} {i}: {(saw if isinstance(saw, str) else json.dumps(saw, ensure_ascii=False, default=str))[:420]}"; print(l); open(LOG, 'a').write(l + '\n')
    if not ok: BAD.append(i)
A = Anon()
READ = [r[0] for r in sql("select distinct table_name from information_schema.role_table_grants where table_schema='public' and grantee='authenticated' and privilege_type='SELECT' and table_name not like 'library%' order by 1")]
FN = [r[0] for r in sql("select distinct p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where nspname='public' and p.pronargs=0 and p.provolatile='s' and has_function_privilege('authenticated',p.oid,'execute')")]
def sees(u, kids=()):
    """Everything this account can read: every readable table, every argument-free read, and the parent's day list."""
    day = sql("select (now() at time zone 'Asia/Kolkata')::date + g from generate_series(0,7) g")
    jobs = [(t, lambda t=t: u.get(t)) for t in READ] + [(f, lambda f=f: u.rpc(f)) for f in FN] + [(f'day {c} {d[0]}', lambda c=c, d=d: u.rpc('get_parent_attendance_sessions', target_child=c, target_day=d[0])) for c in kids for d in day]
    with ThreadPoolExecutor(8) as x: got = list(x.map(lambda j: (j[0], j[1]()), jobs))
    o = {n: d for n, (s, d) in got if s < 300 and d}
    return json.dumps(o, ensure_ascii=False)
def obs(u, b, kids, text, kind='student', status='recorded', i=None): i = i or nid(); return i, u.rpc('save_observation', target_academy=u.ac, target_observation=i, expected_revision=0, target_batch=b, target_session=None, audience_kind=kind, recipient_ids=kids, note_text=text, desired_status=status)
def queue(u, i, kids, rq=None): return u.rpc('queue_parent_feedback', target_academy=u.ac, target_observation=i, expected_revision=1, target_request=rq or i, selected_students=kids, selected_media=[])
def say(u, b, text, key=None): return u.rpc('send_batch_announcement', target_batch=b, message=text, key_in=key or nid())

# ---------------------------------------------------------------- V6-R-11
tag = RUN[-5:]
show = coach('found', 'Nila', studio=f'Quill{tag} Arts'); hide = coach('hid', 'Uma', studio=f'Quill{tag} Secret'); me = coach('seek', 'Tara', studio=f'Seeker {tag}')
check('R11 discovery on', show.rpc('academy_set_discovery', p_discoverable=True, p_area='Mylapore, Chennai')[1] is True, 'on')
s, d = me.rpc('academy_lookup', p_query='Qu'); check('R11 two letters: nothing', s == 200 and d == [], [s, d])
s, d = me.rpc('academy_lookup', p_query='Q u '); check('R11 two letters and spaces: nothing', s == 200 and d == [], [s, d])
s, d = me.rpc('academy_lookup', p_query=f'Quill{tag}'); check('R11 found: name and area only', d == [{'name': f'Quill{tag} Arts', 'area': 'Mylapore, Chennai'}], d)
s, d = me.rpc('academy_lookup', p_query=f'Quill{tag} Secret'); check('R11 hidden with its exact name', d == [], d)
s, d = me.rpc('request_academy_link', p_name=f'Quill{tag} Secret', p_area=''); s2, d2 = me.rpc('request_academy_link', p_name=f'Nowhere {tag}', p_area=''); check('R11 asking to link tells nothing about a hidden one', (s, d if s < 300 else d.get('message')) == (s2, d2 if s2 < 300 else d2.get('message')), [s, d, s2, d2])
s, d = me.get('academies', f'select=*&name=ilike.*Quill{tag}*'); check('R11 table: no row of another academy', s == 200 and d == [], [s, d])
check('R11 guest cannot search', A.rpc('academy_lookup', p_query=f'Quill{tag}')[0] in (401, 403, 404), A.rpc('academy_lookup', p_query=f'Quill{tag}'))
s, d = A.get('academies'); check('R11 guest reads no academy', s in (401, 403) or d == [], [s, d])
show.rpc('academy_set_discovery', p_discoverable=False); check('R11 control: switched off is gone', me.rpc('academy_lookup', p_query=f'Quill{tag}')[1] == [], 'gone')

# ---------------------------------------------------------------- the academy of 24 to 26
o = coach('own', 'Leela', studio=f'Leela {tag}'); b = batch(o, 'Evening Art'); b2 = batch(o, 'Junior Art'); weekly(o, b, [1, 2, 3, 4, 5, 6, 7], '18:00'); weekly(o, b2, [1, 3, 5], '10:00')
r1 = kid(o, 'Rohan Mehta', [b]); z1 = kid(o, 'Zoya Khan', [b]); k1 = kid(o, 'Kavya Iyer', [b2]); left = kid(o, 'Tanveer Gill', [b2])
P1 = parent(o, 'rohan', [(r1, 'Rohan')]); P2 = parent(o, 'zoya', [(z1, 'Zoya')]); P3 = parent(o, 'kavya', [(k1, 'Kavya')])
ch = {p.email: [x['id'] for x in p.get('family_children')[1]] for p in (P1, P2, P3)}
adm = invited(o, 'adm', 'Asha', b, True); inv = invited(o, 'inv', 'Ravi', b); out_ = coach('other', 'Other', studio=f'Other {tag}')
view = lambda p: sees(p, ch.get(p.email, ()))

# ---------------------------------------------------------------- V6-R-24: nothing before, exactly the text after, once
W = f'Rohan mixed green on his own {tag}'
i, r = obs(o, b, [r1], W, status='draft'); check('R24 draft saved', r[0] == 200, r[0]); check('R24 draft: not in any family', not any(W in view(p) for p in (P1, P2, P3)), 'three families read')
q = queue(o, i, [r1]); check('R24 a draft cannot be queued', q[0] >= 400, q)
i2, r = obs(o, b, [r1], W); check('R24 recorded, not queued: not in any family', r[0] == 200 and W not in view(P1), r[0])
for n, u in (('administrator', adm), ('invited coach', inv), ('another coach', out_), ('parent', P1), ('guest', A)):
    q = u.rpc('queue_parent_feedback', target_academy=o.ac, target_observation=i2, expected_revision=1, target_request=nid(), selected_students=[r1], selected_media=[]); check(f'R24 {n} cannot send', q[0] >= 400, q)
s, d = http('POST', '/rest/v1/parent_feedback_handoffs', o.tok, {'id': nid(), 'request_id': nid(), 'academy_id': o.ac, 'observation_id': i2, 'observation_revision': 1, 'student_id': r1, 'media_ids': [], 'snapshot': {'note': 'x'}, 'reviewed_by': o.id}); check('R24 no direct write of a sent message', s >= 400, [s, d])
s, d = http('POST', '/rest/v1/parent_feedback_feed', o.tok, {'child_id': ch[P1.email][0], 'snapshot': {'note': 'x'}}); check('R24 no direct write into the parents list', s >= 400, [s, d])
q1 = queue(o, i2, [r1]); q2 = queue(o, i2, [r1]); q3 = queue(o, i2, [r1], nid()); feed = P1.get('parent_feedback_feed')[1]
check('R24 sent three times, there once, word for word', [x['snapshot']['note'] for x in feed] == [W] and q1[1] == q2[1] == q3[1], [q1, q3, len(feed)])
check('R24 the other families read nothing of it', not any(tag in json.dumps(p.get('parent_feedback_feed')[1]) for p in (P2, P3)), 'none')
s, d = o.rpc('save_observation', target_academy=o.ac, target_observation=i2, expected_revision=1, target_batch=b, target_session=None, audience_kind='student', recipient_ids=[r1], note_text=W + ' CHANGED', desired_status='recorded'); check('R24 words changed afterwards do not reach the parent unapproved', 'CHANGED' not in view(P1), [s])
s, d = http('PATCH', f'/rest/v1/parent_feedback_handoffs?observation_id=eq.{i2}', o.tok, {'snapshot': {'note': 'x'}}); check('R24 a sent message cannot be rewritten', 'x' != P1.get('parent_feedback_feed')[1][0]['snapshot']['note'] and s >= 400, s)
g, r = obs(inv, b, [r1, z1], f'We painted leaves {tag}', 'batch'); check('R24 an invited coach saves', r[0] == 200, r[0]); x = inv.rpc('v6_ask_owner', target_observation=g); check('R24 saved for the owner reaches no family', 'painted leaves' not in view(P1) + view(P2), x)
W2 = f'Bring an apron {tag}'
for n, u in (('parent', P1), ('guest', A), ('another coach', out_)): q = say(u, b, W2); check(f'R24 {n} cannot broadcast', q[0] >= 400, q)
q = say(inv, b2, W2); check('R24 invited coach cannot broadcast to a class not theirs', q[0] >= 400, q)
key = nid(); a1 = say(o, b, W2, key); a2 = say(o, b, W2, key); an = P1.rpc('get_parent_announcements')[1]
check('R24 broadcast twice under one key is there once', len([x for x in an if W2 in json.dumps(x)]) == 1 and a2[1][0]['duplicate'], [a1, a2]); check('R24 a class the child is not in gets nothing', W2 not in view(P3), 'P3 none')
a3 = say(o, b, 'Other words ' + tag, key); check('R24 one key cannot carry other words', 'Other words' not in view(P1), a3)

# ---------------------------------------------------------------- V6-R-26 names, every door
NAMES = ['Rohan was great', 'well done ROHAN!', "Rohan's work", 'Mehta family note', 'rohan', '“Rohan”', 'Rohan-Zoya pair', 'Ｒｏｈａｎ did it', 'Ro\u200bhan did it', 'Rohán did it', 'Kavya from the other class']
for n in NAMES:
    r = obs(o, b, [r1, z1], n, 'batch')[1]; check(f'R26 group note refused: {n!r}', r[0] >= 400, r)
    r = say(o, b, n); check(f'R26 broadcast refused: {n!r}', r[0] >= 400 and 'name' in json.dumps(r[1]).lower(), r)
check('R26 control: a text without a name goes', obs(o, b, [r1, z1], f'The class mixed colours {tag}', 'batch')[1][0] == 200, 'saved')
r = obs(o, b, [r1], 'Rohan helped Zoya today')[1]; check("R26 note for one child naming another refused", r[0] >= 400, r); r = obs(o, b, [r1], 'Rohan helped Kavya today')[1]; check('R26 naming a child of another class refused', r[0] >= 400, r)
r = obs(o, b, [r1], 'Rohan helped today')[1]; check('R26 control: own name allowed', r[0] == 200, r[0])
r = obs(o, b, [r1, z1], 'Two children, one note')[1]; check('R26 a note for one child cannot go to two', r[0] >= 400, r)
for n, u in (('administrator', adm), ('invited coach', inv)):
    r = obs(u, b, [r1, z1], 'Rohan was great', 'batch')[1]; check(f'R26 {n}: group note with a name refused', r[0] >= 400, r); r = say(u, b, 'Rohan was great'); check(f'R26 {n}: broadcast with a name refused', r[0] >= 400, r)
r = say(o, b, 'Rohanbhai did well'); check('R26 a look-alike without an answer refused', r[0] >= 400, r); o.rpc('v6_ordinary_words', recipient=b, said='Rohanbhai did well', words=['Rohanbhai']); r = say(o, b, 'Rohanbhai did well too'); check('R26 an answer holds for that text only', r[0] >= 400, r)
r = o.rpc('v6_ordinary_words', recipient=b, said='Rohan did well', words=['Rohan']); r2 = say(o, b, 'Rohan did well'); check('R26 a certain name cannot be answered away', r2[0] >= 400, [r, r2])
sql(f"update students set archived_at=now() where id='{left}'"); r = say(o, b, 'Tanveer was here before'); check('R26 a child who left is not named either', r[0] >= 400, r)
# private conversation
L = {r[1]: r[0] for r in sql(f"select id,student_id from parent_coach_links where academy_id='{o.ac}'")}
r = o.rpc('send_family_message', target_link=L[r1], body_in='Zoya pushed him'); check('R26 private: another child refused', r[0] >= 400, r); r = o.rpc('send_family_message', target_link=L[r1], body_in=f'Rohan forgot his brush {tag}'); check('R26 private: own child allowed', r[0] == 200, r)
check("R26 private message read by that parent only", f'his brush {tag}' in view(P1) and f'his brush {tag}' not in view(P2) + view(P3) + view(inv), 'read back'); r = P2.rpc('send_family_message', target_link=L[r1], body_in='hello'); check('R26 another parent cannot write there', r[0] >= 400, r)
for n, u in (('administrator', adm), ('invited coach', inv), ('guest', A)): r = u.rpc('send_family_message', target_link=L[r1], body_in='hi'); check(f'R26 {n} cannot write in the owner’s conversation', r[0] >= 400, r)
# cancel, room, class name, holiday, plan
ses = [r[0] for r in sql(f"select id from class_sessions where batch_id='{b}' and starts_at>now()+interval '3 hours' order by starts_at limit 4")]
r = o.rpc('cancel_class', target_session=ses[0], reason='Kavya is unwell and Rohan too'); check('R26 cancel reason with a name reaches no family', 'unwell' not in view(P2) + view(P1), r)
r = say(o, b, 'Class is off today: Rohan is unwell'); check('R26 cancel message with a name refused', r[0] >= 400, r)
r = say(o, b, 'Evening Art moved to Friday 5pm. Rohan asked'); check('R26 move message with a name refused', r[0] >= 400, r)
sql(f"update class_sessions set room='Rohan home' where id='{ses[1]}'"); check('R26 a room with a name is not read by another family', 'Rohan home' not in view(P2), 'read back')
sql(f"update batches set name='Rohan and friends' where id='{b}'"); v = view(P2); check('R26 a class named after a child: not read by another family', 'Rohan and friends' not in v, 'read back'); check('R26 control: the class is still listed for them', len(re.findall(r'"batch_name": "[^"]+"', v)) > 0, re.findall(r'"batch_name": "[^"]*"', v)[:2])
sql(f"update batches set name='Evening Art' where id='{b}'")
r = o.rpc('add_academy_holiday', target_academy=o.ac, on_in=sql("select current_date+3")[0][0], name_in='Rohan birthday'); check('R26 holiday name is not read by another family', 'birthday' not in view(P2), r[0])
r = o.rpc('publish_teaching_path', target_batch=b, new_stages=[{'name': 'Rohan week', 'when': 'Week 1', 'acts': ['Zoya paints'], 'signs': []}]); check('R26 teaching plan with a name is not read by another family', 'Rohan week' not in view(P2), r); r = o.rpc('publish_teaching_path', target_batch=b, new_stages=[{'name': 'Colour week', 'when': 'Week 1', 'acts': ['We paint'], 'signs': []}]); check('R26 control: a plan without a name is read', 'Colour week' in view(P2), r)
for p, mine, others in ((P1, 'Rohan', ('Zoya', 'Khan', 'Kavya', 'Tanveer')), (P2, 'Zoya', ('Rohan', 'Mehta', 'Kavya', 'Tanveer')), (P3, 'Kavya', ('Rohan', 'Mehta', 'Zoya', 'Khan', 'Tanveer'))):
    v = view(p); check(f'R26 everything {mine}’s parent can read names no other child', mine in v and not [x for x in others if x in v], [x for x in others if x in v] or 'none')
# ---------------------------------------------------------------- V6-R-25
n1 = kid(o, 'Mira Sen'); n2 = kid(o, 'Mira Sen'); rows = o.get('students', 'select=id,name&name=eq.Mira%20Sen')[1]; check('R25 two of one name, no class: two rows', len(rows) == 2 and {x['id'] for x in rows} == {n1, n2}, rows); check('R25 no class', o.get('enrolments', f'select=id&student_id=in.({n1},{n2})')[1] == [], 'no enrolment')
for n, u in (('another coach', out_), ('parent', P1), ('guest', A), ('invited coach', inv)): r = u.rpc('save_student', target_academy=o.ac, target_student=nid(), student_name='Extra', batch_ids=[]); check(f'R25 {n} cannot add a child', r[0] >= 400, r)
print('FAILED:', BAD); out(os.environ['A3_OUT'] + '/c-rest.json', o=o, inv=inv, adm=adm, P1=P1, P2=P2, b=b, r1=r1, z1=z1)
