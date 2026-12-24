"""Lane RTF: second runs. Joined names for a family; a child who left, once more, with a new coach; an old message after a child joins."""
import rtf_kit as K
from rtf_kit import *
A=coach('m','Asha Verma'); b=batch(A,'MiraKabir'); b2=batch(A,'Beginners'); k=[kid(A,n,[b,b2]) for n in('Om Patil','Mira Sen','Kabir Rao')]; cls(A,b,'-5 min')
P=parent(A,[(k[0],'Om')],'mp'); say('family of Om reads the class named MiraKabir as',[x['batch_name'] for x in P.rpc('get_parent_today_signals')[1]])
say('Kabir here, message naming him',A.rpc('send_batch_announcement',target_batch=b2,message='Kabir was great',key_in=nid())); must(A.rpc('archive_student',target_student=k[2]))
say('Kabir left, message naming him',A.rpc('send_batch_announcement',target_batch=b2,message='Kabir was great',key_in=nid())[0],'family of Om reads',[x['body'] for x in P.rpc('get_parent_announcements')[1]])
o=nid(); r=A.rpc('save_observation',target_academy=A.ac,target_observation=o,expected_revision=0,target_batch=b2,target_session=None,audience_kind='student',recipient_ids=[k[0]],note_text='Om painted with Kabir today',desired_status='recorded'); q=A.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[k[0]],selected_media=[]); say('Kabir left, feedback for Om naming him: saved',r[0],'sent',q[0],'family reads',[x['snapshot']['note'] for x in P.get('parent_feedback_handoffs')[1]])
b3=batch(A,'Leela 5pm'); must(A.rpc('add_batch_students',target_academy=A.ac,target_batch=b3,student_ids=[k[0]])); say(A.rpc('send_batch_announcement',target_batch=b3,message='Class update: Leela 5pm on Thu 24 Dec at 5 PM is cancelled.',key_in=nid())[0]); say('plan',A.rpc('publish_teaching_path',target_batch=b3,new_stages=[{'name':'Leela week','when':'Week 1','acts':['Paint'],'signs':[]}])[0]); kid(A,'Leela Das',[b3])
say('Leela joined; Om\'s family still reads',[(x['batch_name'],x['body']) for x in P.rpc('get_parent_announcements')[1] if 'Leela' in x['body']],[(x['batch_name'],x['stages'][0]['name']) for x in P.rpc('get_parent_teaching_paths')[1]])
open(D+'more.txt','w').write('\n'.join(OUT))
