"""Lane RTL 1: original and new names on the real server: what is sent, what Om's family reads, what a guest reads."""
import sys
from rtl_kit import *
tag=sys.argv[1]
ORIG=[('अदिति','अदितीचा नाच छान झाला','अदितीचा वर्ग'),('ऋषि','ऋषीला शाबास','ऋषीचा वर्ग'),('ज़ोया','जोया ने अच्छा गाया','जोया की कक्षा'),('അരുൺ','അരുണിന്റെ പാട്ട് നന്നായി','അരുണിന്റെ ക്ലാസ്'),('Annemarie Roy','Anne-Marie sang well','Anne-Marie group'),('Mary Ann Dsouza','Maryann sang well','Maryann group'),('Sai Ram','Sairam sang well','Sairam group')]
NEW=[('सृष्टि','सृष्टीचं चित्र छान','सृष्टीचा वर्ग'),('विष्णु','विष्णूने छान काढले','विष्णूची बॅच'),('फ़रहान','फरहान ने अच्छा गाया','फरहान की कक्षा'),('അർജുൻ','അർജുന്റെ പാട്ട് നന്നായി','അർജുന്റെ ക്ലാസ്'),('Abdul Rahman','Abdulrahman sang well','Abdulrahman group'),('Siya-Rose Paul','Siyarose sang well','Siyarose group'),('Jeanluc Pinto','Jean-Luc sang well','Jean Luc group'),('প্রীতি','প্রিতির ছবি সুন্দর','প্রিতির ক্লাস'),('દિયા','દીયાએ ગાયું','દીયાનો વર્ગ'),('ਜੋਇਆ','ਜ਼ੋਇਆ ਨੇ ਗਾਇਆ','ਜ਼ੋਇਆ ਦੀ ਕਲਾਸ'),('அருண்','அருணின் பாட்டு','அருணின் வகுப்பு'),('అనిత','అనితకు బహుమతి','అనిత తరగతి'),('ಕಿರಣ್','ಕಿರಣನ ಚಿತ್ರ','ಕಿರಣನ ತರಗತಿ'),
 ('सई','सईचं चित्र छान','सईचं घर'),('यश','यशसाठी टाळ्या','यशसोबत नाच'),('सीता','सीतेसोबत नाच केला','सीतेसाठी नाच'),('ધ્રુવ','ધ્રુવે સરસ ચિત્ર દોર્યું','ધ્રુવે દોર્યું'),('કબીર','કબીરે સરસ ગાયું','કબીરે ગાયું'),('साईं','साई ने अच्छा गाया','साई की कक्षा'),('ॲलिस','अॅलिस ने गाया','अॅलिस की कक्षा'),('ஸ்ரீராம்','ஶ்ரீராம் நன்றாக பாடினான்','ஶ்ரீராம் வகுப்பு'),('Sairam K','sai ram sang well','sai ram group')]
GOOD=['Beginners','Paper craft','Under 7','Weekend batch','हिंदी वर्ग','शनिवार रविवार वर्ग','सकाळची बैच','मुलांचा वर्ग']
A=coach(tag,'Rina Shah'); b=batch(A,'Beginners'); show(b); o=kid(A,'Om Patil',[b])
for n,_,_ in ORIG+NEW: kid(A,n,[b])
c0=cls(A,b,'-9 min'); cls(A,b,'1 day'); P=parent(A,[(o,'Om')],tag+'p')
for n,m,c in ORIG+NEW:
    x=batch(A,c); show(x); cls(A,x,'2 days'); r=A.rpc('send_batch_announcement',target_batch=b,message=m,key_in=nid()); say('original' if (n,m,c) in ORIG else 'new','| child',n,'| message',m,'|','refused' if r[0]>=300 else 'SENT')
for c in GOOD[1:]: x=batch(A,c); show(x); cls(A,x,'3 days')
for m in ['Paper craft on Friday, bring glue','रविवार वर्ग नहीं है','Weekend batch moves to 5 pm','Under 7 group: bring water']: r=A.rpc('send_batch_announcement',target_batch=b,message=m,key_in=nid()); say('harmless | message',m,'|','refused' if r[0]>=300 else 'SENT')
# Om is in every class: what his family reads as class names
bs=[x[0] for x in sql(f"select id from batches where academy_id='{A.ac}'")]; must(A.rpc('add_batch_students',target_batch=bs[0],student_ids=[o])) if bs[0]!=b else None
for x in bs:
    if x!=b: A.rpc('add_batch_students',target_batch=x,student_ids=[o])
must(draft(A)); r=publish(A); say('publish',r[0]); t=token(A); G=guest(t); allg='\n'.join(TXT(v) for v in G.values())
read=P.rpc('get_parent_announcements')[1]; say('family of Om reads:',[x['body'] for x in read]); 
say('guest reads classes:',[x['name'] for x in G['get_page_batches_by_ref'][1]]); say('names of children in any answer to a guest:',[c for _,_,c in ORIG+NEW if c in allg] or 'none')
json.dump({'c':A.email,'ac':A.ac,'b':b,'p':P.email,'t':t,'names':[c for _,_,c in ORIG+NEW]},open(D+f'names-{tag}.json','w')); save(f'names-{tag}.txt')
