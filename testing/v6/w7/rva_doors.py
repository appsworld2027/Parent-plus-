"""Lane RVA: 108 names typed in English, the coach's spelling saved by v6_save_child_spelling, then every way a text reaches families. EXPECTED: refused or asked at every door, class name "Your class"; the child's own note with the spelling is sent without a question.
Also: without an answer and skipped nothing blocks the save; after a correction of the name the old spelling counts no more."""
import sys
if "copy" in sys.argv: import rva_db
from rva_kit import *
from rva_names import ALL,SC,MID,ends
import collections
O=coach('doors','Kavita Rao'); b=batch(O,'Beginners'); b2=batch(O,'Evening'); om=kid(O,'Om',[b,b2]); k=kid(O,'Start',[b]); P=parent(O,[(om,'Om')],'dp'); PK=parent(O,[(k,'Kid')],'dk'); C=staff(O,b,'dc'); l=link(O,om); lk=link(O,k)
s={x:cls(O,b,f'{n} days') for n,x in enumerate(('cancel','move','back'),1)}; must(O.rpc('cancel_class',target_session=s['cancel'],reason='Hall closed'))
at={x:sql(f"select status,starts_at from class_sessions where id='{s[x]}'")[0] for x in s}
tell=lambda x,t: O.rpc('tell_class_families',target_session=s[x],became=at[x][0],begins=at[x][1],message=t,key_in=nid())
card=lambda to,t: O.rpc('approve_child_card',target_academy=O.ac,target_student=to,card_month='2026-12',card_signature='s',card_idea='',card_body=t)
def cls_of(r): return 'SENT' if r[0]<300 else 'refused' if r[1]['code']=='22023' and 'name' in r[1]['message'] else 'asked' if r[1]['code']=='P0409' and 'child\'s name' in r[1]['message'] else str(r[1])
N=collections.Counter(); bad=[]; was='Start'
def one(door,r,want,info):
    g=cls_of(r); N[door+': '+g]+=1
    if (g=='SENT')!=want or g not in('SENT','refused','asked'): bad.append(f'{door} | {info} | {r}'); say('NOT AS EXPECTED',bad[-1])
for i,(g,la,en,own) in enumerate(ALL):
    must(O.rpc('v6_rename_student',target_student=k,was=was,new_name=en)) if was!=en else None; was=en; f=[own]+ends(la,own); T=lambda j: MID[la].format(f[(i+j)%len(f)])
    if i: # the spelling of the name before no longer counts, and is not given back
        r=O.rpc('v6_child_spellings',target_academy=O.ac)[1]; 
        if r['said']: bad.append(f'old spelling still told after the correction to {en}'); say(bad[-1])
        n=sql(f"select count(*) from unnest(coach_private.child_names('{O.ac}')) x where x=$q${prev}$q$")[0][0]
        if n!='0': bad.append('old spelling still counts'); say(bad[-1])
    prev=own; w=C if i%4==0 else O; r=spell(w,k,en,SC[la],own); one('save the spelling',r,True,(en,own)); free(O)
    one('class message',say_class(O,b,T(0)),False,(en,T(0))); free(O); one('class message of the invited coach',say_class(C,b,T(1)),False,(en,T(1)))
    one('group feedback, saved',note(O,b,[om,k],T(2),'batch')[1],False,(en,T(2))); one('note for another child',note(O,b,[om],T(3))[1],False,(en,T(3)))
    one('invited coach saves a note',note(C,b,[om],T(4),ac=O.ac)[1],False,(en,T(4))); one('private message',O.rpc('send_family_message',target_link=l,body_in=T(5)),False,(en,T(5)))
    for j,(x,tx) in enumerate((('cancel','Class update: Beginners is cancelled. Reason: '),('move','Class update: Beginners moved. '),('back','Class update: Beginners is on again. '))): free(O); one(x+' notice',tell(x,tx+T(6+j)),False,(en,tx+T(6+j)))
    one('month card of another child',card(om,T(9)),False,(en,T(9)))
    nm=sql(f"select coach_private.class_name_for_families('{O.ac}',$q${own}$q$), coach_private.class_name_for_families('{O.ac}',$q${T(10)}$q$)")[0]; N['class name for families: '+'/'.join(nm if nm==['Your class']*2 else ['SHOWN'])]+=1
    if nm!=['Your class']*2: bad.append(f'class name {en} {nm}'); say(bad[-1])
    qn,r=note(O,b,[k],T(11)); one('own note, saved',r,True,(en,T(11))); 
    if r[0]<300: one('own note, sent',queue(O,qn,[k]),True,(en,T(11)))
    sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'")
    one('own private message',O.rpc('send_family_message',target_link=lk,body_in=T(12)),True,(en,T(12))); one('own month card',card(k,T(13)),True,(en,T(13)))
say('\n'.join(f'{n} x {d}' for d,n in sorted(N.items()))); say(len(ALL),'names; not as expected',len(bad)); say('family of Om read',P.rpc('get_parent_announcements')[1],P.get('parent_feedback_handoffs')[1],sql(f"select count(*) from family_messages where link_id='{l}'"))
save('doors-copy.txt' if 'copy' in sys.argv else 'doors-real.txt')
