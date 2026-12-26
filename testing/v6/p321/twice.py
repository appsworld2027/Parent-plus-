"""6207: two devices send the same class message at the same moment."""
from db import *; import threading
o=person('Asha'); a=academy(o); b=batch(a,'Beginners'); kid(a,'Mira Rao',b); out=[]
def go(f): out.append(run(f,o))
for name,f in (('the same words, two devices',lambda k:f"select public.send_batch_announcement('{b}','Please bring crayons tomorrow','{k}')"),('earlier door, post_batch_announcement',lambda k:f"select public.post_batch_announcement('{b}','Bring an apron')")):
    out.clear(); t=[threading.Thread(target=go,args=(f(nid()),)) for _ in range(2)]; [x.start() for x in t]; [x.join() for x in t]; print(name,out, 'rows:',run(f"select body,count(*) from public.batch_announcements where batch_id='{b}' group by 1")[1])
k=nid(); print('one device, the same key twice',run(f"select public.send_batch_announcement('{b}','Third','{k}')",o),run(f"select public.send_batch_announcement('{b}','Third','{k}')",o))
