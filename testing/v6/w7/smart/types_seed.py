"""P296 round 3: thirteen fictional coaches, one of each type, made from facts only. Local services only."""
import sys, os, json; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from priv_api import *
import time
S = format(int(time.time()), 'x'); OUT = {}
def coach(n, name, subject, setup=True):
    u = U(f'p296d-{n}{S}@example.test', True); must(u.rpc('save_coach_profile', p_gender='F', p_expertise=[subject], p_phone='', p_class_name='', p_lat=None, p_lng=None)); u.name = name
    if setup: a = must(u.rpc('create_academy', academy_name=f'{name} Studio', owner_name=name)); u.ac = (a[0] if isinstance(a, list) else a)['id']; must(u.rpc('coach_onboarding_set', p_step='launchpad'))
    OUT[n] = {'email': u.email, 'name': name}; return u
def group(o, name, days, at='16:00', minutes=60, room=''):
    b = nid(); must(http('POST', '/rest/v1/batches', o.tok, {'id': b, 'academy_id': o.ac, 'name': name, 'show_on_page': False, 'monthly_fee_paise': 100000}))
    # Weekly classes, five weeks back (so that a week has a past) and five ahead, at the hour in India.
    sql(f"""insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status,room) select gen_random_uuid(),'{o.ac}','{b}',(d+time '{at}') at time zone 'Asia/Kolkata',(d+time '{at}') at time zone 'Asia/Kolkata'+interval '{minutes} min','scheduled','{room}'
      from (select x::timestamp d from generate_series(current_date-35,current_date+35,interval '1 day') x) y where extract(isodow from d) in ({','.join(str(x) for x in days)})"""); return b
def kids(o, batches, n, start=0):
    for k in ['Om', 'Tara', 'Jay', 'Uma', 'Neel', 'Ira'][start:start + n]: must(o.rpc('save_student', target_academy=o.ac, target_student=nid(), student_name=k + ' Test', age_years=7, guardian_name='G', guardian_email='', guardian_phone='+919800000001', batch_ids=batches))
def prefs(u, **k): sql(f"insert into coach_persona(user_id,prefs) values('{u.id}','{json.dumps(k)}') on conflict (user_id) do update set prefs=coach_persona.prefs||excluded.prefs")
def course(o, b): sql(f"insert into batch_teaching_paths(academy_id,batch_id,version,stages,created_by,created_at) values('{o.ac}','{b}',1,'[{{\"name\":\"Lines that dance\"}},{{\"name\":\"Shapes with faces\"}},{{\"name\":\"Colour magic\"}},{{\"name\":\"My little show\"}}]','{o.id}',now()-interval '2 days')")
def done(o, *bs):
    for b in bs: course(o, b)
o = coach('p1', 'Anya', 'drawing'); b = group(o, 'Beginners', [1, 3, 5]); kids(o, [b], 3); done(o, b)
w = coach('p9', 'Omana', 'phonetics'); b = group(w, 'Little Readers', [2, 4]); b2 = group(w, 'Big Readers', [1, 3]); kids(w, [b, b2], 4); done(w, b, b2)
def invited(n, name, role=None):
    u = coach(n, name, 'phonetics', False); inv = must(w.rpc('create_coach_invite', target_academy=w.ac, batch_id_in=b)); r = u.rpc('v6_accept_invite', p_token=inv.get('token') or inv.get('invite_token')); must(r)
    if role: sql(f"update academy_staff set role='{role}' where user_id='{u.id}'")
    return u
invited('p2', 'Bela'); invited('p10', 'Dina', 'admin')
u = U(f'p296d-p11{S}@example.test', True); OUT['p11'] = {'email': u.email, 'name': 'Asif'}; inv = must(w.rpc('create_assistant_invite', target_academy=w.ac, batch_ids=[b])); must(u.rpc('redeem_assistant_invite', invite_token=inv.get('token') or inv.get('invite_token') if isinstance(inv, dict) else inv))
c = coach('p3', 'Chitra', 'drawing'); group(c, 'Beginners', [1, 3]); prefs(c, weekFrom='text')
c = coach('p4', 'Esha', 'gymnastics'); group(c, 'Beginners', [2, 4])
c = coach('p5', 'Farida', 'drawing'); g = [group(c, n, [d]) for d, n in enumerate(['Mon Art', 'Tue Art', 'Wed Art', 'Thu Art', 'Fri Art'], 1)]; kids(c, g, 5); done(c, *g)
c = coach('p6', 'Gita', 'phonetics'); g = group(c, 'Little group', [1, 3]); kids(c, [g], 4); done(c, g); prefs(c, teachingMode='at_home')
c = coach('p7', 'Hema', 'gymnastics'); g = group(c, 'Weekend gym', [6, 7], '10:00'); kids(c, [g], 4); done(c, g)
c = coach('p8', 'Indu', 'football'); g = [group(c, 'Morning squad', [1, 2, 3, 4, 5], '07:00', 120), group(c, 'Evening squad', [1, 2, 3, 4, 5], '17:00', 120)]; kids(c, g, 6); done(c, *g)
c = coach('p12', 'Jaya', 'football'); g = [group(c, 'Kothrud', [1, 3], '16:00', 60, 'Kothrud Ground'), group(c, 'Baner', [2, 4], '16:00', 60, 'Baner School')]; kids(c, g, 5); done(c, *g)
c = coach('p13', 'Kavya', 'phonetics'); g = group(c, 'Readers', [2, 4]); kids(c, [g], 3); done(c, g); prefs(c, lastSeenAt=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() - 40 * 86400)))
json.dump(OUT, open(sys.argv[1], 'w')); print(json.dumps(OUT))
