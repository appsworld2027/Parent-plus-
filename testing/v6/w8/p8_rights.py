"""P307, V6.4 section 8 lines 4 and 5, on real local services: who may read or write a setup, and what the record holds. Fictional accounts only.
EXPECTED (written first): only the owner writes; the owner and an administrator read; a visitor, another coach, an invited coach, a parent and a signed-in stranger get nothing, and are refused when they write; nobody writes to the tables directly.
The same id again changes nothing; the same id from another academy is refused; a time without a class is left out; the date cannot be given by the app."""
import sys, json, threading; sys.path.insert(0,__file__.rsplit('/',2)[0]+'/w7')
import rtf_kit as F; from priv_api import *
bad=0
def ok(n,good,*x):
    global bad; bad+=not good; print('ok  ' if good else 'DIFF',n,*[json.dumps(v,ensure_ascii=False)[:260] for v in x])
O=F.coach('p8o','Owner One'); X=F.coach('p8x','Other Owner'); T=U(f'p8-str{F.S}@example.test',True); A=Anon()
b=F.batch(O,'Beginners'); xb=F.batch(X,'Clay')
def staff(n,role='coach'):
    u=U(f'p8-{n}{F.S}@example.test',True); i=must(O.rpc('create_coach_invite',target_academy=O.ac,batch_id_in=b)); u.rpc('v6_accept_invite',p_token=i.get('token') or i.get('invite_token')); u.rpc('coach_onboarding_set',p_step='launchpad')
    if role!='coach': sql(f"update academy_staff set role='{role}' where user_id='{u.id}'")
    return u
C=staff('coa'); D=staff('adm','admin'); print('staff',sql(f"select role from academy_staff where academy_id='{O.ac}' order by 1"))
P=F.parent(O,[(F.kid(O,'Tara',[b]),'Tara')],'p8p')
def at(ac,bt,day,h): sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) select gen_random_uuid(),'{ac}','{bt}',t,t+interval '1 hour','scheduled' from (select ((date_trunc('week',now() at time zone a.timezone)+interval '{7+day} days {h} hours') at time zone a.timezone) t from academies a where a.id='{ac}') z")
at(O.ac,b,0,16); at(O.ac,b,2,16); at(X.ac,xb,1,17)
I=lambda bt,d,h: {'batch':bt,'day':d,'start':h}
rec=lambda who,i,ac,way,items: who.rpc('record_class_setup',p_id=i,p_academy=ac,p_way=way,p_items=items)
one=nid(); base=[I(b,0,'16:00'),I(b,2,'16:00')]
for n,w in (('visitor',A),('stranger',T),('other owner',X),('invited coach',C),('administrator',D),('parent',P)): r=rec(w,nid(),O.ac,'text',base); ok(f'write by {n} refused',r[0]>=400,r)
ok('nothing written by them',sql('select count(*) from class_setups where academy_id=\''+O.ac+"'")==[['0']])
r=rec(O,one,O.ac,'voice',base); ok('owner writes',r==(200,{'classes':1,'sessions':2}),r)
was=sql(f"select way,classes,sessions,created_at from class_setups where id='{one}'")
r=rec(O,one,O.ac,'text',[I(b,0,'16:00')]); ok('same id again: same answer, nothing changed',r==(200,{'classes':1,'sessions':2}) and was==sql(f"select way,classes,sessions,created_at from class_setups where id='{one}'"),r)
r=rec(X,one,X.ac,'text',[I(xb,1,'17:00')]); ok('same id from another academy refused',r[0]>=400,r)
r=rec(O,nid(),O.ac,'text',[I(xb,1,'17:00')]); ok("another academy's class refused",r[0]>=400,r)
r=rec(X,nid(),O.ac,'text',[I(xb,1,'17:00')]); ok('own class into another academy refused',r[0]>=400,r)
r=rec(O,nid(),O.ac,'manual',base); ok('classes that have a record keep it',r==(200,{'classes':0,'sessions':0}),r)
r=rec(O,nid(),O.ac,'manual',[I(b,4,'16:00')]); ok('a time without a class is not recorded',r==(200,{'classes':0,'sessions':0}),r)
ok('one row in all',sql(f"select count(*) from class_setups where academy_id='{O.ac}'")==[['1']],sql(f"select s.way,i.day,i.starts from class_setup_items i join class_setups s on s.id=i.setup_id where i.academy_id='{O.ac}' order by 2"))
for n,w,want in (('visitor',A,0),('stranger',T,0),('other owner',X,0),('invited coach',C,0),('parent',P,0),('owner',O,1),('administrator',D,1)):
    s,i=w.get('class_setups'),w.get('class_setup_items'); num=lambda r: len(r[1]) if isinstance(r[1],list) else 0; ok(f'read by {n}',(num(s),num(i))==(want,2*want),s[0],num(s),num(i))
    u=w.get('week_read_uses'); ok(f'  how often AI read, closed to {n}',u[0]>=400,u[0])
row={'id':nid(),'academy_id':O.ac,'user_id':O.id,'way':'text','classes':1,'sessions':1,'created_at':'2020-01-01T00:00:00Z'}
for n,w in (('visitor',None),('owner',O.tok),('other owner',X.tok),('administrator',D.tok)):
    for t,q,body in (('class_setups',f'id=eq.{one}',{'way':'photo'}),('class_setup_items',f'setup_id=eq.{one}',{'day':5}),('week_read_uses','id=gt.0',{'at':'2020-01-01T00:00:00Z'})):
        got=[http('POST',f'/rest/v1/{t}',w,row if t=='class_setups' else {'setup_id':one,'academy_id':O.ac,'batch_id':b,'day':4,'starts':'09:00'} if 'items' in t else {'academy_id':O.ac,'user_id':O.id})[0],http('PATCH',f'/rest/v1/{t}?{q}',w,body)[0],http('DELETE',f'/rest/v1/{t}?{q}',w)[0]]; ok(f'{n}: no direct insert, update, delete on {t}',min(got)>=400,got)
for n,w in (('visitor',A),('owner',O),('other owner',X)): r=w.rpc('reserve_week_read',p_academy=O.ac,p_user=O.id); ok(f'counting by {n} refused',r[0]>=400,r[0])
for n,items in (('no list',{}),('empty',[]),('a name in it',[{**base[0],'name':'Tara'}]),('day 7',[I(b,7,'16:00')]),('25:00',[I(b,0,'25:00')]),('day in quotes',[I(b,'0','16:00')]),('211 lines',[I(b,0,'16:00')]*211),('not an id',[I('x',0,'16:00')])): r=rec(O,nid(),O.ac,'text',items); ok(f'refused: {n}',r[0]>=400,r)
r=rec(O,nid(),O.ac,'email',base); ok('refused: an unknown way',r[0]>=400,r)
at(O.ac,b,3,9); got=[]; same=nid(); th=[threading.Thread(target=lambda: got.append(rec(O,same,O.ac,'photo',[I(b,3,'09:00')]))) for _ in range(8)]; [t.start() for t in th]; [t.join() for t in th]
ok('eight at once with one id: one record',all(g==(200,{'classes':1,'sessions':1}) for g in got) and sql(f"select count(*) from class_setup_items where setup_id='{same}'")==[['1']],got[:2])
fn=lambda tok,ac,words='Beginners on Monday at 4 pm',**k: http('POST','/functions/v1/week-read',tok,{'academy':ac,'way':'text','words':words,**k})
for n,t in (('visitor',None),('stranger',T.tok),('other owner',X.tok),('invited coach',C.tok),('administrator',D.tok),('parent',P.tok)): r=fn(t,O.ac); ok(f'week-read refuses {n}',r[0] in (401,403),r)
ok('week-read counted nothing for them',sql(f"select count(*) from week_read_uses where academy_id='{O.ac}'")==[['0']])
for n,r in (('2,001 letters',fn(O.tok,O.ac,'x'*2001)),('only blanks',fn(O.tok,O.ac,'  ')),('unknown way',fn(O.tok,O.ac,way='email'))): ok(f'week-read refuses {n}',r[0]==400,r)
got=[]; th=[threading.Thread(target=lambda: got.append(fn(O.tok,O.ac)[0])) for _ in range(14)]; [t.start() for t in th]; [t.join() for t in th]; ok('fourteen at once: ten read, four told of the limit',sorted(got)==[200]*10+[429]*4,sorted(got))
sql(f"update week_read_uses set at=now()-interval '2 days' where user_id='{O.id}'"); sql(f"insert into week_read_uses(academy_id,user_id,at) select '{O.ac}','{O.id}',now()-interval '3 days' from generate_series(1,50)"); r=fn(O.tok,O.ac); ok('sixty in 30 days: the month is full',r==(429,{'code':'LIMIT_MONTH'}),r)
r=http('DELETE',f'/rest/v1/batches?id=eq.{b}',O.tok); print('removing a class directly',r[0]); sql(f"delete from class_sessions where batch_id='{b}'")
try: sql(f"delete from academies where id='{O.ac}'"); ok('an academy removed takes its record along',sql(f"select (select count(*) from class_setups where academy_id='{O.ac}')+(select count(*) from class_setup_items where academy_id='{O.ac}')+(select count(*) from week_read_uses where academy_id='{O.ac}')")==[['0']])
except RuntimeError as e: print('academy not removable by hand:',str(e)[:200])
print('DIFFERENT:',bad)
