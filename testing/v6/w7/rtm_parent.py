"""Lane RTM: gives a child of this coach's class a parent account. python3 rtm_parent.py <coach mail> <class name>. Local services only. Prints the parent's e-mail."""
import sys,time
from priv_api import *
mail,cls=sys.argv[1],sys.argv[2]; o=U(mail); ac=sql(f"select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='{mail}'")[0][0]; ba=sql(f"select id from batches where academy_id='{ac}' and name='{cls}'")[0][0]
k=nid(); must(o.rpc('save_student',target_academy=ac,target_student=k,student_name='Tiya',age_years=8,guardian_name='G',guardian_email='',guardian_phone='+919800000001',batch_ids=[ba]))
p=U('rtm-par'+format(int(time.time()),'x')+'@example.test',True); f=nid(); c=nid(); must(http('POST','/rest/v1/parent_families',p.tok,{'id':f,'owner_id':p.id,'name':'Fam','parent_name':'Parent','timezone':'Asia/Kolkata'}))
code=must(o.rpc('issue_parent_link_invite',target_academy=ac,target_student=k,guardian_email=p.email)); must(http('POST','/rest/v1/family_children',p.tok,{'id':c,'family_id':f,'name':'Tiya','color':'sun'}))
r=must(p.rpc('claim_parent_link',invite_code=code,target_child=c)); must(o.rpc('review_parent_connection_request',target_request=r,approve=True)); print(p.email)
