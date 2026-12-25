"""W7 lane PRIV: small client for the local stack (GoTrue, PostgREST behind the gate). Fictional accounts only; never the hosted project."""
import json, subprocess, time, urllib.request, urllib.error, uuid
BASE='http://127.0.0.1:54321'; KEY='sb_publishable_example_public_test_key'; PW='fictional-pass-9'
def http(m,path,tok=None,body=None,extra=None):
    h={'apikey':KEY,'content-type':'application/json',**(extra or {})}
    if tok: h['authorization']='Bearer '+tok
    r=urllib.request.Request(BASE+path,method=m,headers=h,data=None if body is None else json.dumps(body).encode())
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(r,timeout=30) as x: s,t=x.status,x.read().decode()
    except urllib.error.HTTPError as e: s,t=e.code,e.read().decode()
    try: return s,json.loads(t) if t else None
    except ValueError: return s,t
def sql(q):
    p=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt','-F','\t','-v','ON_ERROR_STOP=1','-c',q],capture_output=True,text=True)
    if p.returncode: raise RuntimeError(p.stderr.strip()[:400])
    return [l.split('\t') for l in p.stdout.split('\n') if l]
class U:
    def __init__(s,email,new=False):
        s.email=email
        c,d=http('POST','/auth/v1/signup' if new else '/auth/v1/token?grant_type=password',None,{'email':email,'password':PW})
        if 'access_token' not in (d or {}): raise RuntimeError(f'{email} {c} {d}')
        s.tok,s.id,s.refresh=d['access_token'],d['user']['id'],d['refresh_token']
    def rpc(s,f,**a): return http('POST','/rest/v1/rpc/'+f,s.tok,a)
    def get(s,t,q='select=*'): return http('GET',f'/rest/v1/{t}?{q}',s.tok)
class Anon:
    email='anonymous'; id=None; tok=None
    def rpc(s,f,**a): return http('POST','/rest/v1/rpc/'+f,None,a)
    def get(s,t,q='select=*'): return http('GET',f'/rest/v1/{t}?{q}',None)
def must(r):
    if r[0]>=300: raise RuntimeError(str(r)[:400])
    return r[1]
def nid(): return str(uuid.uuid4())
