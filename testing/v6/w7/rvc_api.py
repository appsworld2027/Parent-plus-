"""Lane RVC: who may call the new function, and an app from before this batch (it sends, then marks, in two calls). Own academy only."""
import sys, urllib.request
from rvc_seed import *
t=sys.argv[1]; v=json.load(open(Q+t+'.json')); O=X(v['owner']); A=X(v['admin']); C=X(v['coach']); P=X(v['pr']); O2=X(json.load(open(Q+'h.json'))['owner'])
row=lambda i: sql(f"select status,notice_state,cancel_told,starts_at::text from class_sessions where id='{i}'")[0]
msgs=lambda b: sql(f"select (select count(*) from announcement_deliveries d where d.announcement_id=a.id),body from batch_announcements a where batch_id='{b}' order by created_at")
def tell(u,i,state,at,msg,key=None): return u.rpc('tell_class_families',target_session=i,became=state,begins=at,message=msg,key_in=key or nid())
i=v['ids']['some1']; must(O.rpc('cancel_class',target_session=i,reason='Hall is closed')); at=row(i)[3]
for n,u in (('invited coach',C),('admin',A),('parent',P),('another owner',O2),('nobody signed in',Anon())): print(n,'tell',str(tell(u,i,'cancelled',at,'Class is cancelled'))[:140],'| mark',str(u.rpc('mark_class_notice_sent',target_session=i))[:120],'|',row(i)[:3],len(msgs(v['some'])))
for n,u in (('admin',A),('invited coach',C),('owner',O)):
    print(n,'writes the mark into the table',str(http('PATCH',f'/rest/v1/class_sessions?id=eq.{i}',u.tok,{'notice_state':'sent'}))[:160],row(i)[:3])
print('wrong state',str(tell(O,i,'scheduled',at,'It is on'))[:150]); print('wrong time',str(tell(O,i,'cancelled','2026-12-31T00:00:00Z','x'))[:150]); print('null state',str(tell(O,i,None,at,'x'))[:150]); print('empty',str(tell(O,i,'cancelled',at,'  '))[:150]); print('no key',str(O.rpc('tell_class_families',target_session=i,became='cancelled',begins=at,message='x',key_in=None))[:150]); print('names a child',str(tell(O,i,'cancelled',at,'Rohan Mehta is ill, so no class'))[:200]); print(row(i)[:3],len(msgs(v['some'])))
k=nid(); print('told',tell(O,i,'cancelled',at,'Beginners is cancelled',k),row(i)[:3]); print('same key',tell(O,i,'cancelled',at,'Beginners is cancelled',k),len(msgs(v['some'])))
s=sql(f"select (starts_at)::text,(ends_at)::text,batch_id,coalesce(room,'') from class_sessions where id='{i}'")[0]
back=lambda c,st: O.rpc('save_class_session',target_academy=v['ac'],target_session=c,target_batch=s[2],begins_at=s[0],finishes_at=s[1],class_room=s[3],class_status=st)
print('back',str(back(i,'scheduled'))[:80],row(i)[:3]); print('late copy of the cancel message',str(tell(O,i,'cancelled',at,'Beginners is cancelled',k))[:160],row(i)[:3])
print('cancel again',O.rpc('cancel_class',target_session=i,reason='Hall is closed')[0],row(i)[:3]); print('the first message a second time, class cancelled again',tell(O,i,'cancelled',at,'Beginners is cancelled',k),row(i)[:3],msgs(v['some']))
# the older app: two calls
def old(c,words,mark=True):
    r=O.rpc('send_batch_announcement',target_batch=sql(f"select batch_id from class_sessions where id='{c}'")[0][0],message=words,key_in=nid()); m=O.rpc('mark_class_notice_sent',target_session=c) if mark else '-'; return str(r)[:140],str(m)[:40],row(c)[:3]
for kind,mark in (('all2',True),('all3',False),('none2',True)):
    c=v['ids'][kind]; s=sql(f"select (starts_at)::text,(ends_at)::text,batch_id,coalesce(room,'') from class_sessions where id='{c}'")[0]
    print('OLD APP',kind,'mark' if mark else 'mark lost'); O.rpc('cancel_class',target_session=c,reason='Hall is closed'); print('  cancel',old(c,kind+' cancelled',mark)); print('  back',back(c,'scheduled')[0],row(c)[:3]); print('  told back',old(c,kind+' on again')); 
