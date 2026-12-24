# Q302c: who may read or change an invited coach's voice note (candidate 202612252100), asked of the database as each person. Local database only.
import subprocess, sys
def q(sql, who=None):
    pre = f"set role authenticated; set request.jwt.claims='{{\"sub\":\"{who}\",\"role\":\"authenticated\"}}';" if who else ('set role anon; ' if who == '' else '')
    r = subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt','-v','ON_ERROR_STOP=1','-c',pre+sql],capture_output=True,text=True)
    return (r.stdout.strip() or '(nothing)') if r.returncode == 0 else 'REFUSED ' + next((l for l in r.stderr.split('\n') if 'ERROR' in l),'')[8:90]
A=q("select id from academies where name like 'Arjun%' order by created_at desc limit 1"); OWN=q(f"select owner_id from academies where id='{A}'"); OTHER=q("select owner_id from academies where name like 'Ananya%' order by created_at desc limit 1")
INV=q(f"select user_id from academy_staff where academy_id='{A}' order by granted_at limit 1"); COL=q("select id from auth.users where email='q302c-colleague@example.test'")
if COL=='(nothing)':
    COL=q("insert into auth.users(id,email,aud,role,instance_id) values(gen_random_uuid(),'q302c-colleague@example.test','authenticated','authenticated','00000000-0000-0000-0000-000000000000') returning id")
    print('colleague', COL, q(f"insert into academy_staff(academy_id,user_id,role,batch_ids,granted_by) select '{A}','{COL}',role,batch_ids,granted_by from academy_staff where user_id='{INV}' and academy_id='{A}' returning role"))
B=q(f"select id from batches where academy_id='{A}' and name like 'Beginners%'"); B2=q(f"select id from batches where academy_id='{A}' and name like 'Advanced%'")
OB=q(f"select b.id from batches b join academies a on a.id=b.academy_id where a.owner_id='{OTHER}' limit 1")
make=lambda who,b,a=A: q(f"select create_voice_note('{a}','{b}',null,20)",who)
print('coach, own class      ', make(INV,B)[:8]); print('coach, other class     ', make(INV,B2)); print('coach, other academy   ', make(INV,OB,q(f"select id from academies where owner_id='{OTHER}' limit 1"))); print('no account             ', make('',B)); print('owner, own             ', make(OWN,B)[:8])
N=make(INV,B); D=q(f"insert into voice_drafts(voice_note_id,academy_id,transcript,language,status) values('{N}','{A}','Someone jumped.','en','draft') returning id"); I=q(f"insert into voice_draft_items(draft_id,academy_id,name_unclear,text,status,scope) values('{D}','{A}',true,'Someone jumped.','pending','student') returning id")
for n,w in (('speaker',INV),('owner',OWN),('colleague of the class',COL),('other academy',OTHER),('no account','')):
    print(f'{n:23}','note',q(f"select count(*) from voice_notes where id='{N}'",w),'draft',q(f"select count(*) from voice_drafts where id='{D}'",w),'lines',q(f"select count(*) from voice_draft_items where id='{I}'",w),'audio',q(f"select coach_private.voice_path_allowed('{A}/{N}.audio')",w))
IN=q(f"select student_id from enrolments where batch_id='{B}' limit 1"); OUT=q(f"insert into students(academy_id,name) values('{A}','Not In Class') returning id")
for n,w in (('owner',OWN),('colleague',COL),('other academy',OTHER)): print(n,'assigns:',q(f"select assign_voice_draft_item('{I}','{IN}')",w),'| finishes:',q(f"select finish_voice_draft('{D}','{{}}','{{{I}}}')",w),'| discards:',q(f"select discard_voice_note('{N}')",w))
print('speaker, child of no class:',q(f"select assign_voice_draft_item('{I}','{OUT}')",INV)); print('speaker, child of the class:',q(f"select assign_voice_draft_item('{I}','{IN}')",INV))
OID=q(f"select id from observations where academy_id='{A}' order by created_at desc limit 1"); print('coach sends to families:',q(f"select queue_parent_feedback('{A}','{OID}',1,gen_random_uuid(),array['{IN}']::uuid[],'{{}}')",INV))
q(f"update academy_staff set revoked_at=now() where user_id='{INV}' and academy_id='{A}'"); print('after access ended: note',q(f"select count(*) from voice_notes where id='{N}'",INV),'new note',make(INV,B),'finish',q(f"select finish_voice_draft('{D}','{{}}','{{{I}}}')",INV)); q(f"update academy_staff set revoked_at=null where user_id='{INV}' and academy_id='{A}'")
q(f"update voice_draft_items set flag_category='harm' where id='{I}'"); print('safety line approved:',q(f"select finish_voice_draft('{D}','{{{I}}}','{{}}')",INV)); print('speaker discards:',q(f"select discard_voice_note('{N}')",INV), q(f"select state from voice_notes where id='{N}'"))
