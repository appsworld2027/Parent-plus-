"""Lane RTJ 2: a child who left (archived), and one who only left the class; every way a name can reach another family, by direct call."""
from rtj_kit import *
PATH=lambda w:[{'name':'Colour play','when':'Weeks 1 to 4','acts':[w],'signs':['Mixes a colour']}]
A=coach('la','Ananya Rao'); b=batch(A,'Beginners'); b2=batch(A,'Advanced')
k={n:kid(A,n,[b,b2]) for n in ['Om Patil','Mira Sen','Kabir Rao','Leela Das','Joy Fernandes','Will Pinto','May Thomas','Rose Dsouza','Kabir Shah']}
s=cls(A,b,'-20 min'); cls(A,b,'1 day')
P=parent(A,[(k['Om Patil'],'Om')],'lo'); Q=parent(A,[(k['Kabir Shah'],'Kabir')],'lk')
must(A.rpc('archive_student',target_student=k['Kabir Rao'])); day=sql("select (now() at time zone 'Asia/Kolkata')::date - 1")[0][0]
sql(f"update enrolments set starts_on=starts_on-10 where academy_id='{A.ac}'"); r=A.rpc('end_enrolment',target_student=k['Leela Das'],target_batch=b,end_date=day); say('Kabir Rao archived; Leela Das leaves only the class',r[0],r[1])
link=lambda p: sql(f"select id from parent_coach_links where parent_user_id='{p.id}' and active limit 1")[0][0]
def feedback(kidname,words,kind='student',ids=None):
    o=nid(); ids=ids or [k[kidname]]; a=A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=s,audience_kind=kind,recipient_ids=ids,note_text=words,desired_status='recorded')
    if a[0]>=300: return a
    return A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=ids,selected_media=[])
def ways(words,bad,who='Om Patil',p=None):
    p=p or P
    W={'broadcast':lambda:A.rpc('send_batch_announcement',target_batch=b,message=words,key_in=nid()),'cancel notice':lambda:A.rpc('send_batch_announcement',target_batch=b,message=f'Class update: Beginners on Thu 24 Dec at 5 PM is cancelled. {words}',key_in=nid()),
     'group feedback':lambda:feedback('',words,'batch',[k['Om Patil'],k['Mira Sen']]),'private feedback':lambda:feedback(who,words),'month card':lambda:A.rpc('approve_child_card',target_academy=A.ac,target_student=k[who],card_month=day[:7],card_signature='x'+nid(),card_idea='',card_body=words),
     'month card idea':lambda:A.rpc('approve_child_card',target_academy=A.ac,target_student=k[who],card_month=day[:7],card_signature='x'+nid(),card_idea=words,card_body='A good month'),
     'private message':lambda:A.rpc('send_family_message',target_link=link(p),body_in=words),'plan step':lambda:A.rpc('publish_teaching_path',target_batch=b,new_stages=PATH(words))}
    out=[]
    for n,f in W.items():
        r=f(); ref=r[0]>=300; want=bad if isinstance(bad,bool) else (n in bad); out.append(('' if ref==want else '<<< ')+f"{n}: {'refused '+str((r[1] or {}).get('message')) if ref else 'sent'}")
    say('==',repr(words),'to',who); [say('   ',x) for x in out]
def reads(p,names): 
    seen={f:p.rpc(f) for f in('get_parent_today_signals','get_parent_announcements','get_parent_teaching_paths','get_parent_feedback')}
    for t in ('parent_feedback_handoffs','child_cards','family_messages','batches','observations'): seen[t]=p.get(t)
    return [(f,n) for f,v in seen.items() for n in names if n in TXT(v)]
ways('Kabir showed the best kite today',True); ways('Leela showed the best kite today',True); ways('कबीर ने पतंग बनाई. Mira too',True)
say('family of Om reads',reads(P,['Kabir','Leela','Mira']) or 'none of the names')
group=['broadcast','cancel notice','group feedback','plan step']
say('-- a child who is here with the first name of one who left (Kabir Shah / Kabir Rao)')
ways('Kabir mixed two greens today',group,'Kabir Shah',Q); ways('Kabir Rao mixed two greens today',True,'Kabir Shah',Q); ways('Shah and Rao families, bring crayons',True,'Kabir Shah',Q)
say('-- children called Joy, Will, May, Rose leave'); [must(A.rpc('archive_student',target_student=k[n])) for n in('Joy Fernandes','Will Pinto','May Thomas','Rose Dsouza')]
for w in ['It was a joy to teach today. You may bring a rose, we will draw it.','Bring paper on Wed 5 May. Class will start at 5.','We will paint roses next week']: ways(w,False)
for w in ['Will Pinto was great','Joy was great today','May showed the jump','Well done Will']: ways(w,True)
ways('Will you bring crayons? May we start at 5?',False); ways('Will the class start at 5? Yes.',False)
# names of classes
cb=batch(A,'Kabir and Joy 5pm'); cr=batch(A,'Leela mornings'); rc=batch(A,'Rose painting'); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=cb,student_ids=[k['Om Patil']])); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=cr,student_ids=[k['Om Patil']])); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=rc,student_ids=[k['Om Patil']])); [cls(A,x,'-5 min') for x in(cb,cr,rc)]
say('class names the family of Om reads',sorted(x['batch_name'] for x in P.rpc('get_parent_today_signals')[1]),reads(P,['Kabir','Leela','Joy','Rose']) or 'none')
# save_observation: only about who may be written about
o=nid(); say('note ABOUT the child who left',A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=s,audience_kind='student',recipient_ids=[k['Kabir Rao']],note_text='Good kite',desired_status='recorded'))
o=nid(); r=A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=s,audience_kind='student',recipient_ids=[k['Om Patil']],note_text='Om painted with Kabir',desired_status='draft'); say('draft naming him (coach only)',r[0]); r=A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[k['Om Patil']],selected_media=[]); say('   the draft sent as it is',r); r=A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=1,target_batch=b,target_session=s,audience_kind='student',recipient_ids=[k['Om Patil']],note_text='Om painted with Kabir',desired_status='recorded'); say('   the draft recorded',r)
# recorded while harmless, a child named so joins and leaves, then sent
o=nid(); must(A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=s,audience_kind='student',recipient_ids=[k['Om Patil']],note_text='Om painted with Tara',desired_status='recorded')); t=kid(A,'Tara Roy',[b]); must(A.rpc('archive_student',target_student=t)); r=A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[k['Om Patil']],selected_media=[]); say('recorded before Tara came and left, sent after',r)
# spellings the rule does not know, read by a family
z=kid(A,'ज़ोया',[b]); an=kid(A,'Annemarie Roy',[b]); ad=kid(A,'अदिति',[b])
for w in ['जोया ने अच्छा गाया','अदितीचा नाच छान झाला','Anne-Marie sang well','ज़ोया ने अच्छा गाया']: r=A.rpc('send_batch_announcement',target_batch=b,message=w,key_in=nid()); say('message',w,r[0],r[1] if r[0]>=300 else '')
say('family of Om reads',[x['body'] for x in P.rpc('get_parent_announcements')[1] if re.search('जोया|अदिती|Marie',x['body'])])
json.dump({'la':A.email,'p':P.email,'q':Q.email},open(D+'left.json','w')); save('left.txt')
