"""Lane RTQ: lines that got through the rule, on the real server: what is sent, what Om's family reads, what a guest reads."""
import sys
from rtq_kit import *
tag=sys.argv[1]
ROWS=[('Rohan Joshi','Rohanने छान गायले','Rohanचा वर्ग'),('Mira Sen','Miraला शाबास','Miraची बॅच'),('Arun Nair','Arunന്റെ പാട്ട് നന്നായി','Arunന്റെ ക്ലാസ്'),('Kiara Shah','Kiaraએ સરસ ગાયું','Kiaraનો વર્ગ'),('Divya Mani','Divyaவுக்கு பாராட்டு','Divyaவின் வகுப்பு'),('Dhruv Patel','Dhruvbhai sang well','Dhruvbhai group'),('Tanvi Kale','Tanvila shabaas','Tanvicha varga'),
 ('यशराज','यश राज ने अच्छा गाया','यश राज की कक्षा'),('ਹਰਪ੍ਰੀਤ','ਹਰ ਪ੍ਰੀਤ ਨੇ ਗਾਇਆ','ਹਰ ਪ੍ਰੀਤ ਦੀ ਕਲਾਸ'),('செல்வம்','செல்வத்தின் படம் அழகு','செல்வத்தின் வகுப்பு'),('অঙ্কিতা','অংকিতা ভালো গেয়েছে','অংকিতার ক্লাস'),('زویا','زویانے اچھا گایا','زویاکی کلاس')]
A=coach(tag,'Rina Shah'); b=batch(A,'Beginners'); show(b); o=kid(A,'Om Patil',[b])
for n,_,_ in ROWS: kid(A,n,[b])
cls(A,b,'-9 min'); cls(A,b,'1 day'); P=parent(A,[(o,'Om')],tag+'p')
for n,m,c in ROWS:
    x=batch(A,c); show(x); cls(A,x,'2 days'); A.rpc('add_batch_students',target_academy=A.ac,target_batch=x,student_ids=[o]); r=A.rpc('send_batch_announcement',target_batch=b,message=m,key_in=nid()); say('child',n,'| message',m,'|','refused' if r[0]>=300 else 'SENT')
read=P.rpc('get_parent_announcements')[1]; say('family of Om reads:',[x['body'] for x in read])
sg=P.rpc('get_parent_coach_batches'); say('class names in the parent answers:',[c for _,_,c in ROWS if c in TXT(sg)],sg[0])
must(draft(A)); say('publish',publish(A)[0]); G=guest(token(A)); say('guest reads classes:',[x['name'] for x in G['get_page_batches_by_ref'][1]])
json.dump({'c':A.email,'ac':A.ac,'b':b,'p':P.email,'om':o},open(D+f'thr-{tag}.json','w')); save(f'thr-{tag}.txt')
