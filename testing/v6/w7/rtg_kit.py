"""Lane RTG: helpers (own accounts, starting with rtg-). Local services only."""
import json, time, re
from priv_api import *
OUT=[]; D='/tmp/claude-0/s/088294314898/scratchpad/rtg/'
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t[:1300])
import re
S=format(int(time.time()),'x')
def coach(n,name):
    u=U(f'rtg-{n}{S}@example.test',True); must(u.rpc('save_coach_profile',p_gender='F',p_expertise=['drawing'],p_phone='',p_class_name='',p_lat=None,p_lng=None))
    a=must(u.rpc('create_academy',academy_name=f'Studio {S}',owner_name=name)); u.ac=(a[0] if isinstance(a,list) else a)['id']; must(u.rpc('coach_onboarding_set',p_step='launchpad')); return u
def kid(o,name,batches):
    i=nid(); must(o.rpc('save_student',target_academy=o.ac,target_student=i,student_name=name,age_years=8,guardian_name='G',guardian_email='',guardian_phone='+919800000001',batch_ids=batches)); return i
def batch(o,name): i=nid(); must(http('POST','/rest/v1/batches',o.tok,{'id':i,'academy_id':o.ac,'name':name,'show_on_page':False,'monthly_fee_paise':100000})); return i
def cls(o,b,start): return sql(f"insert into class_sessions(id,academy_id,batch_id,starts_at,ends_at,status) values(gen_random_uuid(),'{o.ac}','{b}',date_trunc('minute',now())+interval '{start}',date_trunc('minute',now())+interval '{start}'+interval '30 min','scheduled') returning id")[0][0]
def parent(o,kids,n):
    p=U(f'rtg-{n}{S}@example.test',True); p.fam=nid(); p.kids=[]; must(http('POST','/rest/v1/parent_families',p.tok,{'id':p.fam,'owner_id':p.id,'name':'Fam','parent_name':'Parent '+n,'timezone':'Asia/Kolkata'}))
    for k,nm in kids:
        code=must(o.rpc('issue_parent_link_invite',target_academy=o.ac,target_student=k,guardian_email=p.email)); c=nid(); must(http('POST','/rest/v1/family_children',p.tok,{'id':c,'family_id':p.fam,'name':nm,'color':'sun'}))
        req=must(p.rpc('claim_parent_link',invite_code=code,target_child=c)); must(o.rpc('review_parent_connection_request',target_request=req,approve=True)); p.kids.append(c)
    return p
