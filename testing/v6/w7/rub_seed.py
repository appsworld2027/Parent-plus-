"""Lane RUB: a class with photos and videos of Mira, sent to her family through the app's own rules. Storage does not run here: its rows (storage.objects) are put in by hand, the rest is asked of the real server functions."""
import rtj_kit as K
from rtj_kit import *
D='/tmp/claude-0/s/088294314898/scratchpad/rub/'
class W(V):
    def __init__(s,email,new=False): super().__init__(re.sub(r'^rt[jf]-','rub-',email),new)
K.F.U=W
O=coach('own','Ananya Rao'); b=batch(O,'Beginners'); a=batch(O,'Advanced')
k={n:kid(O,n,[b]) for n in ('Mira Shah','Om Patel','Zubin Vaz','Kabir Khan')}
sql(f"update enrolments set starts_on=starts_on-20 where academy_id='{O.ac}'"); now=cls(O,b,'-2 hours')
P=parent(O,[(k['Mira Shah'],'Mira')],'pm'); Q=parent(O,[(k['Om Patel'],'Om')],'po'); R=parent(O,[(k['Kabir Khan'],'Kabir')],'pk')
for x in (P,R): link=must(x.get('parent_coach_links','select=id'))[0]['id']; must(x.rpc('parent_media_permission',target_link=link,photos=True,videos=True,sharing=True))
def media(name,kind,mime,f,who):
    import os; m=nid(); size=os.path.getsize(D+f) if f else 5000; path=must(O.rpc('prepare_class_media',target_academy=O.ac,target_session=now,target_media=m,subjects=[k[who]],media_kind=kind,mime=mime,size_bytes=size))
    sql(f"insert into storage.objects(bucket_id,name,metadata) values('parentplus-class-media','{path}','{json.dumps({'mimetype':mime,'size':size})}')"); must(O.rpc('finish_class_media',target_academy=O.ac,target_media=m)); return {'id':m,'path':path,'file':f,'name':name}
def send(note,ms,who):
    o=nid(); sql(f"insert into observations(id,academy_id,author_id,batch_id,session_id,status,note,audience,recorded_at) values('{o}','{O.ac}','{O.id}','{b}','{now}','recorded','{note}','student',now())"); sql(f"insert into observation_recipients(observation_id,academy_id,batch_id,student_id) values('{o}','{O.ac}','{b}','{k[who]}')")
    must(O.rpc('queue_parent_feedback',target_academy=O.ac,target_observation=o,expected_revision=1,target_request=o,selected_students=[k[who]],selected_media=[m['id'] for m in ms]))
many=[media(f'p{i}','photo','image/png',f'p{i%3+1}.png','Mira Shah') for i in range(12)]; send('Twelve pictures of the clay day',many,'Mira Shah')
good=media('good','video','video/webm','v.webm','Mira Shah'); bad=media('bad','video','video/mp4','','Mira Shah'); send('A good film and a broken one',[good,bad],'Mira Shah')
kb=[media('kb','photo','image/png','p1.png','Kabir Khan')]; send('Kabir made a boat',kb,'Kabir Khan')
u=W(f'rub-adm{S}@example.test',True)
json.dump({'owner':O.email,'ac':O.ac,'pm':P.email,'po':Q.email,'pk':R.email,'kids':k,'b':b,'a':a,'now':now,'media':many+[good,bad]+kb},open(D+'main.json','w')); print(open(D+'main.json').read()[:600])
for x in (P,Q,R,O): r=x.get('class_media','select=id'); f=x.get('parent_feedback_feed','select=id'); print(x.email, 'media rows', len(r[1]) if r[0]==200 else r, 'feed', len(f[1]) if f[0]==200 else f)
