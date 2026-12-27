"""W7 PRIV (e): the public page as a guest calls it: enquiry limits, hostile text, draft and unpublished pages, what the answers carry."""
from priv_api import *
SH='/tmp/claude-0/s/088294314898/scratchpad/'; S=json.load(open(SH+'shots/priv-state.json')); OUT=[]
def say(*a): t=' '.join(str(x) for x in a); OUT.append(t); print(t[:600])
c=U(S['coach']); g=Anon(); ref=must(c.rpc('get_my_coach_page'))['token']; must(c.rpc('publish_coach_page'))
n=lambda: int(sql(f"select count(*) from visitor_requests where coach_user_id='{c.id}'")[0][0])
sql(f"delete from visitor_requests where coach_user_id='{c.id}'")
def enq(parent='Priya',age=8,phone='9800000011',msg='Can we visit?',r=None): b=n(); s,d=g.rpc('submit_page_enquiry',p_ref=r or ref,parent_in=parent,age_in=age,phone_in=phone,message_in=msg); return f'{s} {json.dumps(d)} stored {n()-b}'
say('good:',enq()); say('same again:',enq()); 
for l,a in [('script text',dict(parent='<b>x</b>',msg='<script>alert(1)</script><img src=x onerror=alert(2)>',phone='9800000012')),('200 letters',dict(msg='a'*200,phone='9800000013')),('201 letters',dict(msg='a'*201,phone='9800000014')),('1 MB message',dict(msg='a'*1000000,phone='9800000014')),('41 letter name',dict(parent='p'*41)),('blank name',dict(parent=' \u200b ')),('age 1',dict(age=1)),('age 18',dict(age=18)),('letters in phone',dict(phone='98000abc11')),('link in message',dict(msg='see www.x.com')),('e-mail in message',dict(msg='me@x.com')),('null fields',dict(parent=None,msg=None,age=None,phone=None)),('unknown page',dict(r='f'*64)),('coach id as page',dict(r=c.id)),('quote',dict(msg="x'); drop table visitor_requests;--",phone='9800000015')),('null byte',dict(msg='a\u0000b',phone='9800000016'))]: say(l+':',enq(**a))
say('one number, three a day:',[enq(phone='9811111111',msg=f'm{i}') for i in range(4)])
say('flood of 30 from new numbers:',[enq(phone=f'98222222{i:02d}',msg=f'f{i}').split(' ',1)[1] for i in range(30)]); say('waiting now',n()); say('a real parent straight after the flood:',enq('Real parent',7,'9833333333','Hello'))
sql(f"update visitor_requests set created_at=created_at-interval '2 hours' where coach_user_id='{c.id}'"); say('next hour, 12 more:',[enq(phone=f'98444444{i:02d}',msg=f'h{i}').split(' ',1)[1] for i in range(12)],'waiting',n()); sql(f"update visitor_requests set created_at=created_at-interval '5 days' where coach_user_id='{c.id}'"); say('a real parent five days later, 20 unread:',enq('Real parent',7,'9833333334','Hello'))
say('guest reads requests:',g.get('visitor_requests')[:2]); say('guest reads pages:',g.get('coach_pages')[:2],g.get('coach_page_snapshots')[0])
page={f:g.rpc(f,**{k:ref}) for f,k in (('public_coach_page_v2','p_ref'),('v6_page_extra','p_ref'),('get_shared_coach_faq_by_ref','p_ref'),('get_page_batches_by_ref','p_ref'),('get_shared_coach_page','p_token'),('get_shared_coach_faq','p_token'),('get_shared_page_batches','p_token'))}
import re
for f,(s,d) in page.items(): t=json.dumps(d,ensure_ascii=False); say(f,s,t[:900]); say('   e-mail:',bool(re.search('@',t)),'coach id:',c.id in t,'any id:',re.findall(r'"[a-z_]*id": "([^"]{0,8})',t)[:3],'child:',re.findall(r'(?i)mira|kabir|\bom\b|zo[eë]|आरव|fernandes',t),'count of children:',re.findall(r'(?i)"[a-z_]*(?:members|students|children|count)[a-z_]*": \d+',t))
must(c.rpc('unpublish_coach_page')); say('== unpublished'); 
for f,k in (('public_coach_page_v2','p_ref'),('v6_page_extra','p_ref'),('get_shared_coach_faq_by_ref','p_ref'),('get_page_batches_by_ref','p_ref'),('get_shared_coach_page','p_token'),('get_shared_coach_faq','p_token'),('get_shared_page_batches','p_token')): say(f,g.rpc(f,**{k:ref}))
sql(f"delete from visitor_requests where coach_user_id='{c.id}'"); say('enquiry to an unpublished page:',enq()); say('draft without a ref as a guest:',g.rpc('v6_page_extra')); m=must(c.rpc('publish_coach_page')); say('published again, same address:',m['token']==ref)
open(SH+'priv-page.txt','w').write('\n'.join(OUT))
