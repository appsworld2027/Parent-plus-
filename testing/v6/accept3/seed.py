"""P303: coaches made from facts only, through sign-in and REST on the local stack. SQL is used only for dates (the API cannot write the past). Fictional."""
import sys, os, json, time; sys.dont_write_bytecode = True; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'w7'))
from priv_api import *
RUN = format(int(time.time() * 1000), 'x')
def mail(tag): return f'q303-{tag}-{RUN}@example.test'
def coach(tag, name, subjects=('drawing',), gender='F', studio=None, setup=True):
    u = U(mail(tag), True); u.name = name; u.ac = None
    must(u.rpc('save_coach_profile', p_gender=gender, p_expertise=list(subjects), p_phone='', p_class_name='', p_lat=None, p_lng=None))
    if setup:
        a = must(u.rpc('create_academy', academy_name=studio or f'{name} Studio', owner_name=name)); u.ac = (a[0] if isinstance(a, list) else a)['id']; must(u.rpc('coach_onboarding_set', p_step='launchpad'))
    return u
def batch(o, name, fee=100000):
    i = nid(); must(http('POST', '/rest/v1/batches', o.tok, {'id': i, 'academy_id': o.ac, 'name': name, 'show_on_page': False, 'monthly_fee_paise': fee})); return i
def weekly(o, b, days, at='16:00', minutes=60, back=0, ahead=35, room=''):
    """Classes on ISO weekdays at an hour in India, from `back` days ago to `ahead` days ahead."""
    sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status,room) select gen_random_uuid(),'{o.ac}','{b}',(d+time '{at}') at time zone 'Asia/Kolkata',(d+time '{at}') at time zone 'Asia/Kolkata'+interval '{minutes} min','scheduled','{room}' from (select x::timestamp d from generate_series((now() at time zone 'Asia/Kolkata')::date-{back},(now() at time zone 'Asia/Kolkata')::date+{ahead},interval '1 day') x) y where extract(isodow from d) in ({','.join(map(str, days))})")
def one(o, b, start, minutes=60):
    """One class that starts `start` (an interval, may be negative) from now."""
    return sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values(gen_random_uuid(),'{o.ac}','{b}',date_trunc('minute',now())+interval '{start}',date_trunc('minute',now())+interval '{start}'+interval '{minutes} min','scheduled') returning id")[0][0]
def kid(o, name, batches=(), age=8):
    i = nid(); must(o.rpc('save_student', target_academy=o.ac, target_student=i, student_name=name, age_years=age, guardian_name='G', guardian_email='', guardian_phone='+919800000001', batch_ids=list(batches))); return i
def parent(o, tag, kids):
    p = U(mail(tag), True); fam = nid(); must(http('POST', '/rest/v1/parent_families', p.tok, {'id': fam, 'owner_id': p.id, 'name': 'Fam', 'parent_name': 'Parent ' + tag, 'timezone': 'Asia/Kolkata'}))
    for k, n in kids:
        code = must(o.rpc('issue_parent_link_invite', target_academy=o.ac, target_student=k, guardian_email=p.email)); c = nid()
        must(http('POST', '/rest/v1/family_children', p.tok, {'id': c, 'family_id': fam, 'name': n, 'color': 'sun'}))
        must(o.rpc('review_parent_connection_request', target_request=must(p.rpc('claim_parent_link', invite_code=code, target_child=c)), approve=True))
    return p
def invited(o, tag, name, b, admin=False):
    u = U(mail(tag), True); u.name = name; u.ac = o.ac; must(u.rpc('save_coach_profile', p_gender='F', p_expertise=['drawing'], p_phone='', p_class_name='', p_lat=None, p_lng=None))
    inv = must(o.rpc('create_coach_invite', target_academy=o.ac, batch_id_in=b)); must(u.rpc('v6_accept_invite', p_token=inv.get('token') or inv.get('invite_token'))); must(u.rpc('coach_onboarding_set', p_step='launchpad'))
    if admin: sql(f"update academy_staff set role='admin' where user_id='{u.id}'")
    return u
def prefs(u, **k): sql(f"insert into coach_persona(user_id,prefs) values('{u.id}','{json.dumps(k)}') on conflict (user_id) do update set prefs=coach_persona.prefs||excluded.prefs")
def away(u, days): prefs(u, lastSeenAt=time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() - days * 86400)))
def out(path, **who): json.dump({k: ({'email': v.email, 'id': v.id, 'ac': getattr(v, 'ac', None)} if hasattr(v, 'email') else v) for k, v in who.items()}, open(path, 'w'), ensure_ascii=False)
