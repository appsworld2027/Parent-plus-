"""Lane RUD: one family with several children for the parent's Schedule tab (QA-DEF-13742). Two academies; one child paused, one who left, one without classes, one of another family. Local only."""
from rud_seed import *
def link(O,P,student,child):
    code=must(O.rpc('issue_parent_link_invite',target_academy=O.ac,target_student=student,guardian_email=P.email)); req=must(P.rpc('claim_parent_link',invite_code=code,target_child=child)); must(O.rpc('review_parent_connection_request',target_request=req,approve=True))
def note(O,k,b,words):
    o=nid(); must(O.rpc('save_observation',target_academy=O.ac,target_observation=o,expected_revision=0,target_batch=b,target_session=None,audience_kind='student',recipient_ids=[k],note_text=words,desired_status='recorded'))
    r=O.rpc('queue_parent_feedback',target_academy=O.ac,target_observation=o,expected_revision=1,target_request=nid(),selected_students=[k],selected_media=[]); print('sent',r[0],str(r[1])[:200])
O=coach('famo','Meera Rao'); b=batch(O,'Beginners'); a=batch(O,'Rohan Mehta batch'); O2=coach('fam2','Kavita Iyer'); c=batch(O2,'Chess club'); e=batch(O,'Quiet group')
R=kid(O,'Rohan Mehta',[b,a]); M=kid(O,'Mira Mehta',[b]); L=kid(O,'Leena Mehta',[b]); N=kid(O,'Nita Mehta',[e]); X=kid(O,'Xavier Dsouza',[a]); R2=kid(O2,'Rohan Mehta',[c]); Y=kid(O,'Yash Mehta',[a])
for o in (O,O2): sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{o.ac}'")
ids={'past':cls(O,b,'-70 min'),'running':cls(O,a,'-10 min'),'soon':cls(O,b,'35 min'),'off':cls(O,b,'1 day'),'moved':cls(O,b,'2 days'),'plain':cls(O,b,'3 days'),'named':cls(O,a,'1 day 2 hours'),'chess':cls(O2,c,'1 day 3 hours'),'far':cls(O,b,'9 days')}
print(O.rpc('cancel_class',target_session=ids['off'],reason='Hall is closed')[0]); s=sql(f"select (starts_at-interval '4 hours')::text,(ends_at-interval '4 hours')::text from class_sessions where id='{ids['moved']}'")[0]; print(O.rpc('move_class',target_session=ids['moved'],begins_at=s[0],finishes_at=s[1])[0])
P=parent(O,[(R,'Rohan'),(M,'Mira'),(L,'Leena'),(N,'Nita'),(Y,'Yash')],'fam'); link(O2,P,R2,P.kids[0]); Q=parent(O,[(X,'Xavier')],'famx')
for k,bb in ((R,b),(M,b),(L,b),(N,e),(Y,a),(X,a)): note(O,k,bb,'Kept a steady pace today')
today=sql("select (now() at time zone 'Asia/Kolkata')::date::text")[0][0]
print('pause',O.rpc('pause_enrolment',target_student=M,target_batch=b,from_day=today,until_day=None)); print('left',O.rpc('end_enrolment',target_student=L,target_batch=b,end_date=today)); sql(f"update enrolments set ends_on='{today}'::date-1 where student_id='{L}'")
print('other family asks for Rohan:',Q.rpc('get_parent_attendance_sessions',target_child=P.kids[0],target_day=today)); print('nobody signed in:',Anon().rpc('get_parent_attendance_sessions',target_child=P.kids[0],target_day=today)); print('sql',sql(f"select starts_at at time zone 'Asia/Kolkata',status from class_sessions where academy_id='{O.ac}' order by 1"))
json.dump({'owner':O.email,'pr':P.email,'px':Q.email,'ac':O.ac,'fam':P.fam,'b':b,'a':a,'kids':P.kids},open(D+'fam.json','w'))
