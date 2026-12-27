"""Lane RTU, after RTS: the faults a second time with other children and accounts, the original lines of 13580 to 13583, and ordinary sentences that are refused."""
from rtu_kit import *
A=coach('again','Meera Rao'); b=batch(A,'Beginners'); om=kid(A,'Om Patil',[b]); cls(A,b,'1 day'); P=parent(A,[(om,'Om')],'ap')
for n in ('Priya Shah','Diya Jain','रिया','രോഹൻ','విక్రమ్','అర్జున్','অভিজিৎ','ज्योत्स्ना'): kid(A,n,[b])
say('== a second time, new children (expected refused or asked)')
for c,t in (('Priya Shah','প্রিয়া ভালো গেয়েছে'),('Diya Jain','દિયાએ સરસ ગાયું'),('रिया','Riya sang well'),('രോഹൻ','രോഹന്റെ നൃത്തം നന്നായി'),('అర్జున్','అర్జున్\u200cకోసం చప్పట్లు'),('অভিজিৎ','অভিজিতের ছবি সুন্দর'),('ज्योत्स्ना','ज्योत्सना ने अच्छा नाचा')): say('child',c,'|',t,'|',res(say_class(A,b,t)))
say('family of Om reads',reads(P))
say('== original lines of 13580 to 13582 (expected refused or asked)'); O=coach('orig','Rina Shah'); q=batch(O,'Beginners'); o=kid(O,'Om Patil',[q]); own={}
ROWS=[('Rohan Joshi','Rohanने छान गायले'),('Mira Sen','Miraला शाबास'),('Arun Nair','Arunന്റെ പാട്ട് നന്നായി'),('Kiara Shah','Kiaraએ સરસ ગાયું'),('Divya Mani','Divyaவுக்கு பாராட்டு'),('यशराज','यश राज ने अच्छा गाया'),('जयदेव','जय देव ने गाया'),('ਹਰਪ੍ਰੀਤ','ਹਰ ਪ੍ਰੀਤ ਨੇ ਗਾਇਆ'),('செல்வம்','செல்வத்தின் படம் அழகு'),('ശുഭം','ശുഭത്തിന്റെ ചിത്രം'),('অঙ্কিতা','অংকিতা ভালো গেয়েছে'),('زویا','زویانے اچھا گایا')]
for n,_ in ROWS: kid(O,n,[q])
for n,t in ROWS: say('13580/13582 | child',n,'|',t,'|',res(say_class(O,q,t)),'| asks',O.rpc('v6_words_to_ask',target_batch=q,target_student=None,said=t)[1])
for a,x,t in (('അരുൺ','അരുണ','അരുണയുടെ ചിത്രം നന്നായി'),('கார்த்திக்','கார்த்திகா','கார்த்திகாவுக்கு உதவினான்'),('అరుణ్','అరుణ','అరుణకు సహాయం చేశాడు'),('ಕಾರ್ತಿಕ್','ಕಾರ್ತಿಕಾ','ಕಾರ್ತಿಕಾಳಿಗೆ ಸಹಾಯ')):
    i=kid(O,a,[q]); kid(O,x,[q]); say('13581 | note to',a,'other child',x,'|',t,'|',res(note(O,q,[i],t)[1]),'| the child’s own name',a,res(note(O,q,[i],a)[1]))
say('== 13583 and ordinary sentences (expected: sent or asked, never refused)'); D2=coach('ord','Asha Rao'); w=batch(D2,'Beginners')
ORD=[('અનુ','પાણીની બોટલ અને ટુવાલ લાવજો'),('அனு','அனைவரும் நன்றாக ஆடினார்கள்'),('परी','परीक्षेनंतर भेटू'),('निशा','आज निशाना लगाने का अभ्यास हुआ'),('भूमि','सबने नाटक में अपनी भूमिका अच्छी निभाई'),('जीत','मैच जीतने के लिए रोज़ अभ्यास करें'),('मही','अगले महीने नई कक्षा शुरू होगी'),('दिशा','चारों दिशाओं में दौड़ो'),('மணி','வகுப்பு மாலை ஐந்து மணிக்கு'),('മണി','ക്ലാസ് അഞ്ചു മണിക്ക്'),('Mark Dsouza','Full marks to everyone'),('Rose Paul','We drew roses today')]
for n,_ in ORD: kid(D2,n,[w])
for n,t in ORD: free(D2); ordinary(D2,t,D2.rpc('v6_words_to_ask',target_batch=w,target_student=None,said=t)[1] or ['x']); say('child',n,'|',t,'| after every answer the app can give:',res(say_class(D2,w,t)))
json.dump({'c':A.email,'p':P.email,'o':D2.email},open(D+'again.json','w')); save('again.txt')
