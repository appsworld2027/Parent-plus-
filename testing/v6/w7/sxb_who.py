"""Lane SXB, QA-DEF-13764 with 202612253300, real API. EXPECTED (05-DECISIONS 19, P125 25 Dec): how the owner wrote a name stands; an invited coach adds a spelling only where none is written, also after a skip, may correct their own; owner and admin rights as for correcting the name; another coach, parent, stranger, guest refused."""
import sxb_run,threading
from rva_kit import *
O=coach('who','Kavita Rao'); b=batch(O,'Beginners'); b2=batch(O,'Evening'); K={n:kid(O,n,[b]) for n in ('Adrian','Karen','Leon','Zubin','Diya')}; P=parent(O,[(K['Adrian'],'Adrian')],'wp'); X=coach('oth','Asha Rao')
C1=staff(O,b,'c1'); C1b=staff(O,b,'c1b'); C2=staff(O,b2,'c2'); AD=staff(O,b,'ad',True); R=staff(O,b,'rm'); sql(f"update academy_staff set revoked_at=now() where user_id='{R.id}'")
db=lambda n: sql(f"select script,coalesce(written,'(skipped)'),written_by='{O.id}' from coach_private.child_spellings where student_id='{K[n]}' order by 1")
kept=lambda c,n: [(x['script'],x['written'],x.get('kept',False)) for x in (c.rpc('v6_child_spellings',target_academy=O.ac)[1] or {}).get('said',[]) if x['student']==K[n]]
def s(who,c,n,w,exp,sc='devanagari',was=None):
    r=spell(c,K[n],was or n,sc,w); g='saved' if r[0]<300 else r[1].get('code'); say('ok' if g==exp else 'NOT AS EXPECTED',exp,'|',who,'|',n,w,'|',res(r),'| in the database',db(n)); return g==exp
A='एड्रियन'
say('== the owner wrote it'); s('owner',O,'Adrian',A,'saved')
for w in ('अदिति',None,'एड्रीयन',A): s('invited coach',C1,'Adrian',w,'P0409')
s('invited coach, another script',C1,'Adrian','એડ્રિયન','saved','gujarati'); s('admin replaces the owner',AD,'Adrian','एड्रीयन','P0409'); s('owner changes it',O,'Adrian','अड्रियन','saved'); s('owner changes the coach’s Gujarati one',O,'Adrian','એડ્રીયન','saved','gujarati'); s('invited coach on it now',C1,'Adrian','એડ્રિયન','P0409','gujarati')
say('told: owner',kept(O,'Adrian'),'| invited',kept(C1,'Adrian'),'| admin',kept(AD,'Adrian'))
say('== nobody wrote it'); s('invited coach',C1,'Karen','कैरेन','saved'); s('corrects own',C1,'Karen','करेन','saved'); s('takes own away',C1,'Karen',None,'saved'); s('writes again',C1,'Karen','कैरेन','saved'); s('second invited coach over the first',C1b,'Karen','करन','P0409'); say('told: first',kept(C1,'Karen'),'second',kept(C1b,'Karen'),'owner',kept(O,'Karen')); s('owner changes it',O,'Karen','कॅरेन','saved'); s('first coach on it now',C1,'Karen','कैरेन','P0409')
say('== skipped by the owner'); s('owner skips',O,'Leon',None,'saved'); s('invited coach adds',C1,'Leon','लियोन','saved'); s('owner takes it away',O,'Leon',None,'saved'); s('invited coach adds again',C1,'Leon','लियोन','saved')
say('== after a corrected name'); s('owner',O,'Zubin','ज़ुबिन','saved'); say(res(O.rpc('v6_rename_student',target_student=K['Zubin'],was='Zubin',new_name='Cyrus'))); s('invited coach, old name',C1,'Zubin','साइरस','P0409'); s('invited coach, new name',C1,'Zubin','साइरस','saved',was='Cyrus'); say(res(O.rpc('v6_rename_student',target_student=K['Zubin'],was='Cyrus',new_name='Zubin'))); say('back to the first name:',kept(O,'Zubin'),db('Zubin')); s('invited coach on the first name',C1,'Zubin','ज़ूबिन','saved')
say('invited coach corrects the name of a child the owner answered:',res(C1.rpc('v6_rename_student',target_student=K['Adrian'],was='Adrian',new_name='Adriana')),'| counts',sql(f"select count(*) from unnest(coach_private.child_names('{O.ac}')) x where x='अड्रियन'")[0][0],'| told',kept(O,'Adrian')); O.rpc('v6_rename_student',target_student=K['Adrian'],was='Adriana',new_name='Adrian'); say('name put back:',kept(O,'Adrian'))
say('== others')
for n,c in (('coach of another class',C2),('coach of another academy',X),('parent',P),('removed coach',R),('guest',g)):
    s(n,c,'Adrian','अदिति','42501'); s(n+', skip',c,'Diya',None,'42501'); say('   reads',str(c.rpc('v6_child_spellings',target_academy=O.ac))[:110])
say('== two at once, 12 times: whatever wins, the owner’s stands')
bad=0
for i in range(12):
    sql(f"delete from coach_private.child_spellings where student_id='{K['Diya']}'"); rs={}
    t=[threading.Thread(target=lambda c=c,w=w,n=n: rs.__setitem__(n,res(spell(c,K['Diya'],'Diya','devanagari',w)))) for n,c,w in ((('owner',O,'दिया'),('coach',C1,'दीया')) if i%2 else (('coach',C1,'दीया'),('owner',O,'दिया')))]
    [x.start() for x in t]; [x.join() for x in t]; f=db('Diya'); bad+=f!=[['devanagari','दिया','t']]; say(i,rs,f)
say('not the owner’s in',bad)
t=[threading.Thread(target=lambda c=c,w=w: spell(c,K['Karen'],'Karen','tamil',w)) for c,w in ((C1,'கேரன்'),(C1b,'கரேன்'))]; [x.start() for x in t]; [x.join() for x in t]; say('two invited coaches at once',db('Karen'))
save('who.txt')
