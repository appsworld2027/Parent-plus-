"""Lane RTJ: helpers (own accounts, starting with rtj-). Local services only."""
import json, time, re, sys, rtf_kit as F
from priv_api import *
OUT=[]; D='/tmp/claude-0/s/088294314898/scratchpad/rtj/'; S=format(int(time.time()),'x')
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t[:1500],flush=True)
def save(n): open(D+n,'w').write('\n'.join(OUT)+'\n')
_U=U
class V(_U):
    def __init__(s,email,new=False): super().__init__(email.replace('rtf-','rtj-'),new)
F.U=V; F.S=S; U=V
coach,kid,batch,cls,parent=F.coach,F.kid,F.batch,F.cls,F.parent
g=Anon(); TXT=lambda r: json.dumps(r[1],ensure_ascii=False)
def show(b): sql(f"update batches set show_on_page=true where id='{b}'")
PAGE={'activity':'Drawing','about':'Patient drawing lessons for children','age_group':'6 to 10','area':'Indiranagar','price_note':'₹1,200 a month','experience':'','qualifications':'','philosophy':'','teaching_modes':['home'],'programmes':[],'contact_channels':[]}
def draft(c,**x):
    c.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='Patient drawing lessons for children',p_age_group='6 to 10',p_area='Indiranagar',p_price_note='₹1,200 a month'); return c.rpc('save_coach_page_v2',p={**PAGE,**x})
def publish(c): r=c.rpc('publish_coach_page'); return r
def token(c): r=sql(f"select coalesce(token,'') from coach_pages where user_id='{c.id}'"); return r[0][0] if r else ''
GF=[('public_coach_page_v2','p_ref'),('v6_page_extra','p_ref'),('get_shared_coach_faq_by_ref','p_ref'),('get_page_batches_by_ref','p_ref'),('get_shared_coach_page','p_token'),('get_shared_coach_faq','p_token'),('get_shared_page_batches','p_token')]
def guest(t): return {f:g.rpc(f,**{k:t}) for f,k in GF}
def rename(c,k,name): return c.rpc('rename_student',target_student=k,new_name=name)
