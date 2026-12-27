"""P335: a small PostgREST v13.0.7 on 127.0.0.1:3301 in front of the throwaway database of testing/v6/p321/db.py (db-uri host=/tmp port=55432 dbname=qa, anon role anon, jwt-secret as below). Run from the root of the branch under review. Fictional names only; nothing hosted."""
import sys,hmac,hashlib,base64,json,urllib.request,urllib.parse
sys.path.insert(0,'testing/v6/p321'); from db import *
S=b"a-local-throwaway-secret-of-32-chars-or-more" # invented, of this local server only
def b(x): return base64.urlsafe_b64encode(x).rstrip(b'=').decode()
def tok(u):
    h=b(b'{"alg":"HS256","typ":"JWT"}')+'.'+b(json.dumps({'sub':u,'role':'authenticated','exp':9999999999}).encode()); return h+'.'+b(hmac.new(S,h.encode(),hashlib.sha256).digest())
def rpc(u,f,body,q='',hd={}):
    r=urllib.request.Request(f'http://127.0.0.1:3301/rpc/{f}'+('?'+q if q else ''),data=json.dumps(body).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+tok(u),**hd})
    op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        x=op.open(r); return x.status,x.read().decode()
    except urllib.error.HTTPError as e: return e.code,e.read().decode()
def spent(c): return int(must(run(f"set request.jwt.claim.sub='{c}'; select coach_private.name_guesses()"))[0][0])
