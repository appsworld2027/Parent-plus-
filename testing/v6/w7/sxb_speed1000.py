"""Lane SXB: private message of 990 letters (limit 1,000) to a parent of two, 200 children with spellings; fair and naming another child. Uses the academy of sxb_speed.py with 200 children (sxb-v200)."""
import sxb_run
from rva_kit import *
m=sql("select u.email,a.id from auth.users u join academies a on a.owner_id=u.id where u.email like 'sxb-v200%' order by u.created_at desc limit 1")[0]; O=W(m[0]); O.ac=m[1]; l=sql(f"select id from parent_coach_links where academy_id='{O.ac}' and active limit 1")[0][0]
z='कल की कक्षा बगीचे में होगी. कृपया समय पर आएँ. सब बच्चों ने पहेली पूरी की. '*30
for t in (z[:985].strip()+'.',z[:960].strip()+' एड्रियन ने गाया'):
    a=time.time(); r=O.rpc('send_family_message',target_link=l,body_in=t); say(len(t),'letters, private, parent of two, 200 children:',round(time.time()-a,2),'s',res(r))
save('speed1000.txt')
