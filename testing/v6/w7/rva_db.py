"""Lane RVA: the same calls as priv_api, on a private copy (database "rva" of the local test cluster) that holds the four functions of 202612251700 as shipped; the shared database had older versions of them.
Each call is one transaction as the role `authenticated` with the coach's claims, as PostgREST makes it. Import this before any other kit."""
import json, subprocess, uuid, time, re
import priv_api as A
E={}
class Psql:
    def __init__(s): s.p=subprocess.Popen(['psql','-h','/tmp','-p','55432','-U','postgres','-d','rva','-qAt','-F','\t'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); s.run('\\set VERBOSITY verbose\nset client_min_messages=error;')
    def run(s,q):
        m=uuid.uuid4().hex; s.p.stdin.write(q+f'\n\\echo {m}\n'); s.p.stdin.flush(); out=[]
        while True:
            l=s.p.stdout.readline()
            if l.strip()==m: break
            if not l: raise RuntimeError('psql is gone')
            out.append(l.rstrip('\n'))
        e=[x for x in out if x.startswith('ERROR:')]
        if e: E['last']=e[0]; c,_,t=e[0][6:].strip().partition(':'); return None,(c.strip(),t.strip())
        return out,None
DB=Psql(); LIMIT=['0']
q=lambda v: 'null' if v is None else 'true' if v is True else 'false' if v is False else str(v) if isinstance(v,(int,float)) else ("'"+('{'+','.join('"'+str(x).replace('\\','\\\\').replace('"','\\"')+'"' for x in v)+'}' if isinstance(v,list) else json.dumps(v,ensure_ascii=False) if isinstance(v,dict) else str(v)).replace("'","''")+"'")
def sql(t):
    o,e=DB.run(t.rstrip().rstrip(';')+';')
    if e: raise RuntimeError(str(e)+t[:300])
    return [l.split('\t') for l in o if l]
KIND={}
def call(uid,body,db=None):
    claims=json.dumps(dict(sub=uid,role='authenticated' if uid else 'anon',aud='authenticated')); db=db or DB
    o,e=db.run(f"begin; set local role {'authenticated' if uid else 'anon'}; set local statement_timeout='{LIMIT[0]}'; select set_config('request.jwt.claims',$c${claims}$c$,true) \\g /dev/null\n{body};\ncommit;")
    if e: db.run('rollback;'); return {'42501':403,'P0409':500}.get(e[0],400),{'code':e[0],'message':e[1]}
    return 200,json.loads(o[0]) if o and o[0] else None
def rpc(uid,f,a,db=None):
    if f not in KIND:
        r=sql(f"select proretset or (select typtype='c' from pg_type where oid=prorettype) from pg_proc where proname='{f}' and pronamespace='public'::regnamespace limit 1"); 
        if not r: return 404,{'code':'PGRST202','message':'no such function'}
        KIND[f]=r[0][0]=='t'
    s=', '.join(f'{k} := {q(v)}' for k,v in a.items())
    return call(uid,f"select {'coalesce(jsonb_agg(to_jsonb(r)),$$[]$$)' if KIND[f] else 'coalesce(to_jsonb(r),$$null$$)'} from public.{f}({s}) r",db)
def http(m,path,tok=None,body=None,extra=None):
    if path.startswith('/rest/v1/rpc/'): return rpc(tok,path[13:],body or {})
    t=path[9:].split('?')[0]
    if m=='POST': return call(tok,f"insert into public.{t}({','.join(body)}) values ({','.join(q(v) for v in body.values())})")
    if m=='GET': return call(tok,f"select coalesce(jsonb_agg(to_jsonb(r)),'[]') from public.{t} r")
    raise RuntimeError(m+path)
class U:
    def __init__(s,email,new=False):
        s.email=email
        if new: s.id=str(uuid.uuid4()); sql(f"insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,created_at,updated_at,raw_app_meta_data,raw_user_meta_data) values('{s.id}','authenticated','authenticated','{email}','x',now(),now(),now(),'{{}}','{{}}')")
        else: s.id=sql(f"select id from auth.users where email='{email}'")[0][0]
        s.tok=s.id
    def rpc(s,f,**a): return http('POST','/rest/v1/rpc/'+f,s.tok,a)
    def get(s,t,q='select=*'): return http('GET',f'/rest/v1/{t}?{q}',s.tok)
A.sql,A.http,A.U=sql,http,U
