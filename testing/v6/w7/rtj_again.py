"""Lane RTJ: second run, new coach: spellings the name rule misses, for a family and for a guest."""
from rtj_kit import *
A=coach('ag','Rina Shah'); b=batch(A,'Beginners'); o=kid(A,'Om Patil',[b]); L=[('ज़ोया','जोया ने अच्छा गाया','जोया की कक्षा'),('अदिति','अदितीचा नाच छान झाला','अदितीचा वर्ग'),('ऋषि','ऋषीला शाबास','ऋषीचा वर्ग'),('അരുൺ','അരുണിന്റെ പാട്ട് നന്നായി','അരുണിന്റെ ക്ലാസ്'),('Annemarie Roy','Anne-Marie sang well','Anne-Marie group'),('Mary Ann Dsouza','Maryann sang well','Maryann group'),('Sai Ram','Sairam sang well','Sairam group')]
for n,_,_ in L: kid(A,n,[b])
cls(A,b,'-9 min'); P=parent(A,[(o,'Om')],'ap')
for n,m,c in L:
    x=batch(A,c); show(x); cls(A,x,'2 days'); r=A.rpc('send_batch_announcement',target_batch=b,message=m,key_in=nid()); say('child',n,'| message',repr(m),'refused' if r[0]>=300 else 'SENT')
must(draft(A)); must(publish(A)); t=token(A); read=[x['body'] for x in P.rpc('get_parent_announcements')[1]]; say('family of Om reads',read); say('guest reads class names',[x['name'] for x in g.rpc('get_page_batches_by_ref',p_ref=t)[1]])
# the area once more
C=coach('ar','Asha Verma'); b=batch(C,'Beginners'); show(b); cls(C,b,'1 day'); C.rpc('ensure_coach_page_draft',p_activity='Drawing',p_about='Patient drawing lessons for children',p_age_group='6 to 10',p_area='Rohan Nagar',p_price_note=''); must(publish(C)); kid(C,'Rohan Iyer',[b]); say('second page: area after Rohan joins',repr(guest(token(C))['public_coach_page_v2'][1]['area']))
json.dump({'ag':A.email,'t':t,'p':P.email,'ar':C.email},open(D+'again.json','w')); save('again.txt')
