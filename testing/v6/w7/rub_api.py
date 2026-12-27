"""Lane RUB: how often may a code be guessed, and how often may the admin list be asked? Local login service only."""
import json,urllib.request,urllib.error,time,subprocess
G='http://127.0.0.1:54321'; sql=lambda q:subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt','-c',q],capture_output=True,text=True).stdout.strip()
def call(p,b):
    r=urllib.request.Request(G+p,json.dumps(b).encode(),{'apikey':'sb_publishable_local','content-type':'application/json'})
    try:
        with urllib.request.urlopen(r) as a: return a.status,a.read().decode()[:160]
    except urllib.error.HTTPError as e: return e.code,e.read().decode()[:160]
who=sql("select email from auth.users where email like 'rub-c-%' order by created_at desc limit 1"); out=[]
sql(f"update auth.users set recovery_sent_at=null where email='{who}'"); out.append(f'recover {call("/auth/v1/recover",{"email":who})}')
t=time.time(); got=[call('/auth/v1/verify',{'type':'recovery','email':who,'token':f'{i:06d}'}) for i in range(1,60)]; out.append(f'59 wrong codes in {time.time()-t:.1f} s: '+str({s:sum(1 for g in got if g[0]==s) for s in set(g[0] for g in got)})+' last '+str(got[-1]))
t=time.time(); got=[call('/rest/v1/rpc/library_admin_email',{'p_email':f'a{i}@example.test'})[0] for i in range(300)]; out.append(f'300 questions to the admin list in {time.time()-t:.1f} s: '+str({s:got.count(s) for s in set(got)}))
f='/home/user/Parent-plus-/testing/results/2026-12-23/Q280-v6-w7-batch9/evidence/Q280K2-forgot--limits.txt'; open(f,'w').write('\n'.join(out).replace(who,'admin c')+'\n'); print(open(f).read())
