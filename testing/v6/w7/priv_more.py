"""W7 PRIV (a),(d),(e) on the accounts priv_matrix.py made: approval, consent, leaving, other tables, public page."""
from priv_api import *
SH='/tmp/claude-0/s/088294314898/scratchpad/'; M=json.load(open(SH+'shots/priv-matrix.json')); OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t[:520])
def u(k): x=U(M[k]['email']); x.__dict__.update({a:b for a,b in M[k].items() if a!='tok'}); return x
A,B,R,C2,P,Q=[u(k) for k in ('A','B','R','C2','P','Q')]; G=Anon()
def feed(p): return [x['snapshot']['note'] for x in must(p.get('parent_feedback_feed'))]
def saveo(o,kids,note,oid,rev=0,aud='student',st='recorded',b=None): return o.rpc('save_observation',target_academy=A.ac,target_observation=oid,expected_revision=rev,target_batch=b or A.b,target_session=None,audience_kind=aud,recipient_ids=kids,note_text=note,desired_status=st)
def q(o,kids,oid,rev=1,req=None): return o.rpc('queue_parent_feedback',target_academy=A.ac,target_observation=oid,expected_revision=rev,target_request=req or oid,selected_students=kids,selected_media=[])
say('== (d) every table, rows of an academy or person that is not mine, whole shared database')
tabs={}; 
for t,c in sql("select table_name,column_name from information_schema.columns where table_schema='public'"): tabs.setdefault(t,[]).append(c)
total={t:sql(f'select count(*) from public.{t}')[0][0] for t in tabs}
for n,x,okac in (('Coach B',B,{B.ac}),('Removed coach R',R,{R.ac}),('Guest',G,set()),('Parent P',P,{A.ac})):
    bad=[];seen={}
    for t in sorted(tabs):
        s,d=x.get(t,'select=*&limit=5000')
        if s>=400 or not d: continue
        seen[t]=len(d)
        for r in d:
            if r.get('academy_id') not in (None,*okac) or (r.get('user_id') or r.get('coach_user_id') or r.get('owner_id') or x.id)!=x.id and t not in('parent_coach_links',): bad.append((t,json.dumps(r)[:200]))
    say(n,'sees',seen,'| foreign rows:',len(bad),bad[:4])
say('rows in the database per table:',total)
say('== parents P (Mira) and Q (Om), same class'); say('P feed',feed(P)); say('Q feed',feed(Q)); say('P reads handoffs of Q child:',len([1 for r in must(P.get('parent_feedback_handoffs')) if r['student_id']!=A.k])); say('P students/observations/contacts/facts:',[len(must(P.get(t))) for t in('students','observations','student_contacts','feedback_facts','enrolments','batches','class_sessions','batch_announcements')])
say('== (a) drafts and approval')
o=nid(); must(saveo(A,[A.k],'Mira first words',o,0,st='draft')); say('draft queued by the owner:',q(A,[A.k],o)[0:2]); say('P sees draft:', 'Mira first words' in feed(P))
must(saveo(A,[A.k],'Mira approved words',o,1)); say('recorded, not queued. P sees:', 'Mira approved words' in feed(P)); must(q(A,[A.k],o,2)); say('queued. P sees:', 'Mira approved words' in feed(P), 'Q sees:', 'Mira approved words' in feed(Q))
r=saveo(A,[A.k],'Mira EDITED words',o,2); say('edited after sending:',r[0],'P now sees',[x for x in feed(P) if 'words' in x]); say('old approval against new text:',q(A,[A.k],o,2,nid())[:2])
n=len(feed(P)); say('same request again:',q(A,[A.k],o,2)[0],'new rows for P:',len(feed(P))-n); 
o2=nid(); must(saveo(A,[A.k],'Mira twice',o2)); must(q(A,[A.k],o2)); say('second request, same words:',q(A,[A.k],o2,1,nid())[0],'P sees it',feed(P).count('Mira twice'),'time(s)'); say('queue to a child outside the note:',q(A,[A.k2],o2,1,nid())[:2])
g=nid(); say('group note with whole name:',saveo(A,[A.k,A.k2],'Mira Sen led today',g,0,'batch')[:2]); g=nid(); say('group note with FIRST name, direct call by the owner:',saveo(A,[A.k,A.k2],'Mira led today',g,0,'batch')[0]); say('  queued:',q(A,[A.k,A.k2],g)[0],'Q (Om) sees it:','Mira led today' in feed(Q))
o3=nid(); say('note about Om naming Mira, direct call by the owner:',saveo(A,[A.k2],'Om did better than Mira today',o3)[0]); say('  queued:',q(A,[A.k2],o3)[0],'Q sees:','Om did better than Mira today' in feed(Q))
def ann(o,m,key=None): return o.rpc('send_batch_announcement',target_batch=A.b,message=m,key_in=key or nid())
def anns(p): return [x['body'] for x in must(p.rpc('get_parent_announcements'))]
k=nid(); say('broadcast twice, same key:',ann(A,'Class at five',k),ann(A,'Class at five',k)); say('P sees it',anns(P).count('Class at five'),'time(s)'); say('broadcast naming a child, direct call:',ann(A,'Om Patil was best')[0],'P sees:','Om Patil was best' in anns(P))
say('== a parent as attacker'); 
for f,a in (('save_observation',None),): say('P writes a note:',saveo(P,[A.k],'x',nid())[:2]); say('P queues draft:',q(P,[A.k],M['dr'])[:2]); say('P reads draft by id:',P.get('observations','id=eq.'+M['dr'])[:2]); say('P broadcasts:',ann(P,'x')[:2])
say('== consent withdrawn and child left')
b4=(feed(P),anns(P)); say('before: P feed',len(b4[0]),'announcements',len(b4[1])); must(P.rpc('disconnect_parent_link',target_link=P.link)); say('P withdraws: feed',feed(P),'handoffs',len(must(P.get('parent_feedback_handoffs'))),'announcements',anns(P),'paths',P.rpc('get_parent_teaching_paths')[1],'child cards',P.get('child_cards')[1],'links',[x['active'] for x in must(P.get('parent_coach_links'))])
o4=nid(); must(saveo(A,[A.k],'Mira after goodbye',o4)); say('coach sends after withdrawal:',q(A,[A.k],o4)[0],'P sees',feed(P)); ann(A,'After goodbye'); say('P announcements',anns(P)); say('P message:',P.rpc('send_family_message',target_link=P.link,body_in='x')[:2])
say('before: Q feed',len(feed(Q)),'announcements',len(anns(Q))); say('Om leaves (archive):',A.rpc('archive_student',target_student=A.k2)[:2]); say('Q feed',feed(Q),'handoffs',len(must(Q.get('parent_feedback_handoffs'))),'announcements',anns(Q),'connections',len(Q.rpc('get_parent_coach_connections')[1])); say('save a note for Om after he left:',saveo(A,[A.k2],'Late words',nid())[:2]); say('group message that names a child who has left (whole name):',saveo(A,[A.k],'We will miss Om Patil',nid(),0,'batch')[0])
open(SH+'priv-more.txt','w').write('\n'.join(OUT))
