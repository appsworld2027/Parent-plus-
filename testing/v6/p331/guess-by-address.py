# P331, QA-DEF-13709 on 202612254450: run from the repository's root against the database of testing/v6/p321/db.py, with 4450 put in. Fictional names only.
import sys; sys.path.insert(0,'testing/v6/p321')
from db import *
import json as J
OUT='Aarav Vihaan Zoya Kabir Rohan Zarina Farhan Imran Neelam Yashika Dhruv Kiaan Zubin Simran Harpreet Kavin Nisha Pooja Tanvi Navya Saraswati Myra Diya Kavya Rohit Tejas Vedant Arush Lakshmi Oviya'.split(); NOT='Quillon Bartholomew Mortimer Xanthe Ronald Gregor Winston Hubert Oswald Percival'.split()
o=person('Meera'); a=academy(o); b=batch(a,'Weekend'); b2=batch(a,'Evening'); kid(a,'Mira',b)
for n in OUT: kid(a,n+' Shaikh',b2)
c=coach_in(o,a,b); must(run("select public.save_coach_page('Drawing','We draw every week and learn together','5 to 9','Mylapore','')",c)); right=0; t=time.time()
for n in OUT+NOT:
    w=n[:2]+','+n[2:]; r=run(f"insert into public.coach_profile(user_id,gender,expertise,call_name) values('{c}','F','{{drawing}}','{w}') on conflict (user_id) do update set call_name=excluded.call_name",c)
    r2=run("""select public.save_coach_page_v2('{"slug":""}'::jsonb)""",c); r3=run("select public.publish_coach_page()",c)
    if not (r[0] and r2[0] and r3[0]): print('stopped at',n,r[1],r2[1] if not r2[0] else '',r3[1] if not r3[0] else ''); break
    s=J.loads(r3[1][0][0])['v2']['slug']; child=not s.startswith(n.lower()); right+= child==(n in OUT)
print('right answers',right,'of',len(OUT+NOT),'in %.1f s'%(time.time()-t),'| counted',must(run(f"set request.jwt.claim.sub='{c}'; select coach_private.name_guesses()"))[0][0])
