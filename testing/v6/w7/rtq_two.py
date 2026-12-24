"""Lane RTQ: two children where one name begins the other. A note to one family that names the other child: is it saved, sent and read? And the lines that the message limit hid in rtq_through."""
import sys
from rtq_kit import *
tag=sys.argv[1]
ROWS=[('അരുൺ','അരുണ','അരുണയുടെ ചിത്രം നന്നായി'),('கார்த்திக்','கார்த்திகா','கார்த்திகாவுக்கு உதவினான்'),('అరుణ్','అరుణ','అరుణకు సహాయం చేశాడు'),('ಕಾರ್ತಿಕ್','ಕಾರ್ತಿಕಾ','ಕಾರ್ತಿಕಾಳಿಗೆ ಸಹಾಯ'),('ईशान','ईशा','ईशानं मदत केली'),('अरुण','अरुणा','अरुणाला मदत केली'),('રિયાન','રિયા','રિયાને મદદ કરી')]
A=coach(tag,'Rina Shah'); b=batch(A,'Beginners'); o=kid(A,'Om Patil',[b]); cls(A,b,'-9 min'); cls(A,b,'1 day')
own={}; 
for a,x,_ in ROWS: own[a]=kid(A,a,[b]); kid(A,x,[b])
for i,(a,x,m) in enumerate(ROWS):
    q=nid(); r=A.rpc('save_observation',target_academy=A.ac,target_observation=q,expected_revision=0,target_batch=b,target_session=None,audience_kind='student',recipient_ids=[own[a]],note_text=m,desired_status='recorded')
    h=A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=q,expected_revision=1,target_request=q,selected_students=[own[a]],selected_media=[]) if r[0]<300 else ('-','')
    read='-'
    if h[0]!='-' and h[0]<300:
        P=parent(A,[(own[a],'Child')],f'{tag}p{i}'); d=P.get('parent_feedback_handoffs'); read=[y.get('note') or y.get('note_text') or y.get('body') or y for y in d[1]]
        if not read: h=A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=q,expected_revision=1,target_request=nid(),selected_students=[own[a]],selected_media=[]); read=[y.get('note') or y.get('body') or y for y in P.get('parent_feedback_handoffs')[1]]
        own[a+'p']=P.email
    say('note to',a,'| other child',x,'|',m,'| saved',r[0],'' if r[0]<300 else r[1].get('message'),'| sent',h[0],'' if h[0]=='-' or h[0]<300 else h[1],'| family reads',read)
for n,m in (('অঙ্কিতা','অংকিতা ভালো গেয়েছে'),('زویا','زویانے اچھا گایا'),('ശുഭം','ശുഭത്തിന്റെ ചിത്രം'),('जयदेव','जय देव ने गाया')):
    kid(A,n,[b]); r=A.rpc('send_batch_announcement',target_batch=b,message=m,key_in=nid()); say('class message | child',n,'|',m,'|','SENT' if r[0]<300 else r[1])
P=parent(A,[(o,'Om')],tag+'om'); say('family of Om reads',[y['body'] for y in P.rpc('get_parent_announcements')[1]])
json.dump({'c':A.email,'ac':A.ac,'b':b,'own':own,'p':P.email},open(D+f'two-{tag}.json','w')); save(f'two-{tag}.txt')
