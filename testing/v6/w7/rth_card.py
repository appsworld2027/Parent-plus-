"""Lane RTH, QA-DEF-13497: the functions behind the safety card called directly, by the owner with the older function and by every other role. PHASE=without|with. Local services only."""
import sys
from rth_kit import *
st=json.load(open(D+'state.json')); A=st['ac']; PH=sys.argv[1]; kid=st['kids']['Uma']; own=U(st['owner'])
card=lambda: sql(f"select emergency_contact,pickup,updated_by='{own.id}' from student_safety_cards where student_id='{kid}'")
def seed(): sql(f"delete from student_safety_cards where student_id='{kid}'"); sql(f"insert into student_safety_cards(student_id,academy_id,emergency_contact,pickup,updated_by) values('{kid}','{A}','CONTACTWORD 90000 00002','PICKWORD aunt','{own.id}')")
old=lambda u,c,p: u.rpc('save_student_safety_card',target_student=kid,contact_text=c,pickup_text=p); new=lambda u,c,p,wc,wp: u.rpc('save_safety_card_checked',target_student=kid,contact_text=c,pickup_text=p,was_contact=wc,was_pickup=wp)
say('PHASE',PH,sql('select now()')[0][0]); seed()
say('owner, older function, over an existing card',old(own,'Old 90000 00001','x'),card()); seed()
if PH=='with':
    say('owner, older function, same words',old(own,'CONTACTWORD 90000 00002','PICKWORD aunt'),card())
    sql(f"delete from student_safety_cards where student_id='{kid}'"); say('owner, older function, first card',old(own,'First 90000 00001',''),card()); seed()
    for t,a in (('right card read',('N1','P1','CONTACTWORD 90000 00002','PICKWORD aunt')),('contact read is old',('N2','P2','CONTACTWORD 90000 00002','P1')),('says there was none',('N3','P3',None,None)),('contact right, pick-up null',('N4','P4','N1',None)),('only the pick-up read is old',('N1','P5','N1','P0')),('spaces only',('   ','P6','N1','P1')),('empty',('','P6','N1','P1')),('201 letters',('a'*201,'','N1','P1')),('301 letters pick-up',('N1','b'*301,'N1','P1')),('other case of what was read',('N5','P5','n1','P1')),('spaces round it',('  N6  ',' P6 ','N1','P1'))): say('owner,',t,new(own,*a),card())
    seed()
    for n,e in (('coach','coach'),('administrator','admin'),('assistant','assistant'),('connected parent','parent'),('other owner','other')):
        u=U(st[e]); say(n,'| new, right card',new(u,'Hacked','H','CONTACTWORD 90000 00002','PICKWORD aunt'),'| new, wrong card',new(u,'Hacked','H','no','no'),'| new, none',new(u,'Hacked','H',None,None),'| old',old(u,'Hacked','H'),'| reads',u.rpc('get_student_safety_card',target_student=kid),'| rows',u.get('student_safety_cards')); 
    u=Anon(); say('signed out',new(u,'Hacked','H',None,None),old(u,'Hacked','H'),u.rpc('get_student_safety_card',target_student=kid)); say('after all of them',card())
    say('owner, a child that does not exist',own.rpc('save_safety_card_checked',target_student=nid(),contact_text='a',pickup_text='',was_contact=None,was_pickup=None)); say('owner writes the table itself',http('PATCH',f'/rest/v1/student_safety_cards?student_id=eq.{kid}',own.tok,{'emergency_contact':'Hacked'}),http('POST','/rest/v1/student_safety_cards',own.tok,{'student_id':kid,'academy_id':A,'emergency_contact':'Hacked','pickup':'','updated_by':own.id}),card())
    say('grants',sql("select proname,proacl::text,prosecdef,proconfig::text from pg_proc where proname in ('save_safety_card_checked','save_student_safety_card')"))
    import threading
    bad=0
    for i in range(20):
        seed(); r=[None,None]
        def go(k): r[k]=new(own,'N%d'%k,'P%d'%k,'CONTACTWORD 90000 00002','PICKWORD aunt')[0]
        t=[threading.Thread(target=go,args=(k,)) for k in (0,1)]; [x.start() for x in t]; [x.join() for x in t]
        if sorted(x<300 for x in r)!=[False,True]: bad+=1
    say('20 pairs at the same moment: pairs that did not end as one saved and one refused:',bad)
    bad=0
    for i in range(20):
        sql(f"delete from student_safety_cards where student_id='{kid}'"); r=[None,None]
        def go(k): r[k]=new(own,'N%d'%k,'P%d'%k,None,None)[0]
        t=[threading.Thread(target=go,args=(k,)) for k in (0,1)]; [x.start() for x in t]; [x.join() for x in t]
        if sorted(x<300 for x in r)!=[False,True]: bad+=1
    say('20 pairs of first cards at the same moment, not one and one:',bad)
open(D+f'card-api-{PH}.txt','w').write('\n'.join(OUT))
