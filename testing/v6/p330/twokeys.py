"""P330, 13748 on the real local login service: two devices, a new password, the old key. python3 testing/v6/p330/twokeys.py"""
import sys,time; sys.dont_write_bytecode=True; sys.path.insert(0,'testing/v6/w7')
from priv_api import *
import priv_api
m=f'p330-founder-{int(time.time())}@example.test'; a=U(m,True); sql(f"insert into coach_private.provider_admins(user_id) values('{a.id}') on conflict do nothing"); b=U(m)
FN=[('library_admin_check',{}),('library_course_list',{}),('library_copy_list',{}),('library_course_get',{'p_id':'course:chess'}),('library_course_check',{'p_id':'course:chess'}),('library_course_review',{'p_id':'course:chess'})]
sig=dict(sql("select proname, coalesce(array_to_string(proargnames,','),'') from pg_proc where proname like 'library%' and pronamespace='public'::regnamespace"))
def ask(u): return {f:(lambda r:f"{r[0]} {str(r[1])[:60]}")(u.rpc(f,**({sig[f].split(',')[0]:'course:chess'} if x else x))) for f,x in FN}
print('before, device A',ask(a)); print('before, device B',ask(b))
print('new password from device B:',http('PUT','/auth/v1/user',b.tok,{'password':'fictional-pass-10'})[0]); print('sessions left:',sql(f"select count(*) from auth.sessions where user_id='{a.id}'"))
print('right after, old key of A:',ask(a)); print('right after, B:',ask(b))
c=http('POST','/auth/v1/token?grant_type=password',None,{'email':m,'password':'fictional-pass-10'}); print('new sign-in',c[0]); a.tok=c[1]['access_token']; print('new sign-in asks:',ask(a))
