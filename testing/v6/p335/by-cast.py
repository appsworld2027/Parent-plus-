# P335, G5 of 914-verdict.md: a cast in the address of the request fails after the answer is made; the error says the answer and takes the count back.
from rest import *
OUT='Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya Aarav Vihaan'.split();INV='Quillon Bartholomew Mortimer Xanthe Ronald Gregor Winston Hubert Oswald Percival'.split()
def house():
    o=person('Meera');a=academy(o);bt=batch(a,'Weekend');b2=batch(a,'Evening');kid(a,'Mira',bt)
    for n in OUT: kid(a,n+' Shaikh',b2)
    return bt,coach_in(o,a,bt)
Q=lambda q:urllib.parse.quote(q,safe='=&')
bt,c=house(); right=0; first={}
for n in OUT+INV:
    r=rpc(c,'v6_words_to_ask',{'target_batch':bt,'target_student':None,'said':n+'q ran'},Q('select=pgrst_scalar::_int4'))
    said=r[0]!=200; first.setdefault(said,r); right+=said==(n in OUT)
print('QUESTIONS right',right,'of 40, counted',spent(c)); print(first)
bt,c=house(); first={}; right=0
print(rpc(c,'save_coach_page',dict(p_activity='Drawing',p_about='We draw every week and learn together',p_age_group='5 to 9',p_area='Mylapore',p_price_note=''))[0])
import time;t=time.time()
for n in OUT+INV:
    w=n[:2]+','+n[2:]
    r=(run(f"insert into public.coach_profile(user_id,gender,expertise,call_name) values('{c}','F','{{drawing}}','{w}') on conflict (user_id) do update set call_name=excluded.call_name",c))
    if not r[0]: print('stopped at',n,r[1]); break
    x=rpc(c,'save_coach_page_v2',{'p':{'slug':''}}); assert x[0]==200,x
    r=rpc(c,'publish_coach_page',{},Q('select=pgrst_scalar:pgrst_scalar->v2->>slug::int')); said='coach-' in r[1]; first.setdefault(said,r); right+=said==(n in OUT)
print('ADDRESS right',right,'of 40, counted',spent(c),'%.1fs'%(time.time()-t)); print(first)
