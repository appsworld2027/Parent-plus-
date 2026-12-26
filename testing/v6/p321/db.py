"""P321: the rules in a plain local Postgres (database qa: test fixture for sign-in, every SQL file). No sign-in service and no REST: each call runs as the role `authenticated` with that person's claim. Fictional names."""
import subprocess, uuid, sys, time, json
def run(q, user=None):
    pre = f"set request.jwt.claim.sub='{user}'; set request.jwt.claims='{{\"sub\":\"{user}\",\"role\":\"authenticated\"}}'; set role authenticated;" if user else ''
    p = subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-d','qa','-qAt','-F','\t','-v','ON_ERROR_STOP=1','-c',pre+q],capture_output=True,text=True)
    return (False,p.stderr.strip().split('\n')[0][:200]) if p.returncode else (True,[l.split('\t') for l in p.stdout.split('\n') if l])
def must(r):
    if not r[0]: raise RuntimeError(r[1])
    return r[1]
def nid(): return str(uuid.uuid4())
def person(name):
    u=nid(); must(run(f"insert into auth.users(id,email,email_confirmed_at,is_anonymous) values('{u}','p321-{u[:8]}@example.test',now(),false); insert into public.profiles(id,display_name) values('{u}','{name}') on conflict (id) do update set display_name=excluded.display_name")); return u
def academy(owner,name='Fictional Art House'):
    a=nid(); must(run(f"insert into public.academies(id,owner_id,name) values('{a}','{owner}','{name}')")); return a
def batch(a,name):
    b=nid(); must(run(f"insert into public.batches(id,academy_id,name) values('{b}','{a}','{name}')")); return b
def kid(a,name,b=None,left=False):
    k=nid(); must(run(f"insert into public.students(id,academy_id,name,archived_at) values('{k}','{a}','{name}',{'now()' if left else 'null'})"+(f"; insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values('{a}','{k}','{b}','2020-01-01')" if b else ''))); return k
def coach_in(owner,a,b,name='Ravi'):
    u=person(name); r=must(run(f"select public.create_coach_invite(target_academy=>'{a}',batch_id_in=>'{b}')",owner))[0][0]; j=json.loads(r); t=j.get('token') or j.get('invite_token'); must(run(f"select public.v6_accept_invite(p_token=>'{t}')",u)); return u
