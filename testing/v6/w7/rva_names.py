# -*- coding: utf-8 -*-
"""Lane RVA: the 39 names of round 23 that were silent, and 60 further names of all communities typed in English, each with the coach's own spelling; and the usual endings, as people write them.
Written before the first run. EXPECTED with the spelling saved: every sentence is refused or asked, none silent."""
OLD='''hi Adrian एड्रियन;Alexander एलेक्ज़ेंडर;Bernard बर्नार्ड;Eugene यूजीन;Janet जैनेट;Jerome जेरोम;Justin जस्टिन;Karen कैरेन;Leon लियोन;Patricia पैट्रिशिया;Raymond रेमंड;Rosy रोज़ी;Sandra सैंड्रा;Valerie वैलेरी;Winston विंस्टन;Zachary ज़ैकरी;Agnelo एग्नेलो;Caetano कायतान;Fernandes फ़र्नांडिस;Joaquim जोकिम;Lourdes लूर्डेस;Rosario रोज़ारियो;Azhar अज़हर;Farah फ़राह;Ilyas इलियास;Mehjabeen महजबीन;Chingkhei चिंगखेई;Mawii माविई;Sangay सांगे
pa Fateh ਫ਼ਤਿਹ;Lovepreet ਲਵਪ੍ਰੀਤ;Mehtab ਮਹਿਤਾਬ
ml Aby എബി;Basil ബേസിൽ;Jincy ജിൻസി;Kurian കുര്യൻ;Varghese വർഗീസ്
ta Jenifer ஜெனிபர்;Jerome ஜெரோம்'''
NEW='''mr Beatriz बियाट्रीझ;Conceicao कॉन्सेसांव;Philomena फिलोमिना;Saoirse सीर्शा;Xaviera झेवियरा;Jagruti जागृती;Tukaram तुकाराम;Shripad श्रीपाद
hi Hugh ह्यू;Sean शॉन;Niamh नीव;Zoe ज़ोई;Kiran किरण;Zeeshan ज़ीशान;Ghulam ग़ुलाम;Qurratulain क़ुर्रतुलऐन;Thangjam थांगजाम;Rinchen रिनचेन;Lhakpa ल्हाकपा
ur Khizar خضر;Zulqarnain ذوالقرنین;Ruqayyah رقیہ;Umaima امیمہ;Hafsa حفصہ
pa Jashandeep ਜਸ਼ਨਦੀਪ;Khushwant ਖੁਸ਼ਵੰਤ;Tegbir ਤੇਗਬੀਰ;Sehajveer ਸਹਿਜਵੀਰ
ml Unnikuttan ഉണ്ണിക്കുട്ടൻ;Jijo ജിജോ;Annamma അന്നമ്മ;Zeenath സീനത്ത്;Ouseph ഔസേഫ്;Ammu അമ്മു;Shyam ശ്യാം;Achu അച്ചു
ta Ezhilarasi எழிலரசி;Yazhini யாழினி;Pugazh புகழ்;Tamizh தமிழ்;Ilakkiya இலக்கியா;Kuzhali குழலி;Arul அருள்;Xavier சேவியர்;Selvam செல்வம்
bn Joyita জয়িতা;Srijoni সৃজনী;Bappa বাপ্পা;Oishee ঐশী;Suchitra সুচিত্রা;Sourav সৌরভ;Kheya খেয়া
gu Zarna ઝરણાં;Hetvi હેત્વી;Dhwani ધ્વનિ;Jignesh જીજ્ઞેશ;Khushbu ખુશ્બુ
te Chaitanya చైతన్య;Venkatesh వెంకటేష్;Sirisha శిరీష;Yashaswi యశస్వి;Kranthi క్రాంతి;Jhansi ఝాన్సీ
kn Chinmayi ಚಿನ್ಮಯಿ;Pruthvi ಪೃಥ್ವಿ;Kempegowda ಕೆಂಪೇಗೌಡ;Shreyas ಶ್ರೇಯಸ್;Bhoomika ಭೂಮಿಕಾ;Gowri ಗೌರಿ'''
SC=dict(hi='devanagari',mr='devanagari',pa='gurmukhi',ml='malayalam',ta='tamil',bn='bengali',gu='gujarati',te='telugu',kn='kannada',ur='urdu')
# %s: the name; {m}: name whose last vowel killer is taken off (vowel endings join the consonant)
def m(n):
    for a,b in (('ൻ','ന'),('ർ','ര'),('ൽ','ല'),('ൾ','ള'),('ൺ','ണ'),('ാം','ാമ')):
        if n.endswith(a): return n[:-len(a)]+b
    return n[:-1] if n and n[-1] in '्்്్್੍্્' else n
V=lambda n: n[-1] not in '്்్್ൻർൽൾൺം' # ends in a vowel
def ends(l,n):
    k=m(n)
    if l=='hi': return [n+' ने',n+'ने',n+' को',n+'को',n+' का',n+'की',n+' के साथ',n+' से',n+' में',n+'जी',n+' भी',n+'ही']
    if l=='mr': return [n+'ने',n+'ला',n+'ची',n+'चा',n+'चे',n+'साठी',n+'सोबत',n+'शी',n+'च्या',n+'कडे',n+'ही',n+'नी']
    if l=='ur': return [n+' نے',n+' کو',n+' کی',n+'، ',n+'؟']
    if l=='pa': return [n+' ਨੇ',n+' ਨੂੰ',n+' ਦਾ',n+' ਦੀ',n+' ਨਾਲ',n+'ਨੇ',n+' ਲਈ']
    if l=='gu': return [n+'ને',n+'ની',n+'નું',n+'નો',n+'એ',n+'માટે',n+' સાથે',n+'થી',n+'બેન',n+'ભાઈ']
    if l=='bn': return [n+'কে',n+'র',n+'কেও',n+'ই',n+' এর',n+'দের',n+'ও',n+'তে'] + ([] if V(n) else [n+'ের'])
    if l=='ta': return ([n+'யின்',n+'க்கு',n+'வை',n+'யை',n+'யுடன்',n+'யும்',n+'யிடம்'] if V(n) else [k+'ின்',k+'ுக்கு',k+'ை',k+'ுடன்',k+'ும்',k+'ிடம்',k+'ே'])+([k[:-1]+'ட்டின்' for _ in [0] if n.endswith('ட்')])+([n[:-2]+'த்தின்',n[:-2]+'த்துக்கு'] if n.endswith('ம்') else [])
    if l=='ml': return ([n+'യുടെ',n+'ക്ക്',n+'യെ',n+'യും',n+'യോട്',n+'യുടെയും',n+'വിന്റെ',n+'വിന്',n+'വിനെ'] if V(n) else [k+'ിന്റെ',k+'ിന്',k+'ിനെ',k+'ും',k+'ിനോട്',k+'ിനും',n+'ന്റെ'])
    if l=='te': return [n+'కి',n+'కు',n+'ని',n+'తో',n+' గారు',n+'కోసం']+([k+'ుకు'] if not V(n) else [n+'కూడా'])
    if l=='kn': return [n+'ಗೆ',n+'ನ',n+'ಳ',n+' ಅವರು',n+'ಯನ್ನು',n+'ಯ',n+'ಜೊತೆ']+([k+'ಿಗೆ',k+'ನ್ನು',k+'ಿನ'] if not V(n) else [n+'ಳಿಗೆ'])
MID=dict(hi='आज मैदान में {} बहुत अच्छा खेल हुआ',mr='आज वर्गात {} छान काम झाले',ur='آج کلاس میں {} بہت اچھا کام ہوا',pa='ਅੱਜ ਕਲਾਸ ਵਿੱਚ {} ਸੋਹਣਾ ਕੰਮ ਹੋਇਆ',gu='આજે વર્ગમાં {} સરસ કામ થયું',bn='আজ ক্লাসে {} খুব ভালো কাজ হয়েছে',ta='இன்று வகுப்பில் {} நன்றாக இருந்தது',ml='ഇന്ന് ക്ലാസിൽ {} നന്നായി ചെയ്തു',te='ఈరోజు తరగతిలో {} బాగా చేశారు',kn='ಇಂದು ತರಗತಿಯಲ್ಲಿ {} ಚೆನ್ನಾಗಿ ಆಯಿತು')
def rows(t,g): return [(g,l.split(' ',1)[0],*p.split(' ',1)) for l in t.split('\n') for p in l.split(' ',1)[1].split(';')]
ALL=rows(OLD,'old')+rows(NEW,'new')
if __name__=='__main__':
    import json,sys,subprocess
    L=[]
    for g,l,en,own in ALL:
        for f in [own]+ends(l,own): L.append(dict(g=g,l=l,en=en,own=own,f=f,t=MID[l].format(f)))
        for t in (own,own+'.','“'+own+'”','#'+own,own+','+own): L.append(dict(g=g,l=l,en=en,own=own,f=t,t=t))
    r=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt'],input="select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask,'b',cardinality(o.ask)>0 or o.certain) order by i) from jsonb_array_elements($j$"+json.dumps(L,ensure_ascii=False)+"$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t',array[x->>'en',x->>'own']) n, coach_private.name_check(x->>'t',array[x->>'en']) o;",capture_output=True,text=True,check=True).stdout
    R=json.loads(r); [x.update(c=y['c'],a=y['a'],b=y['b']) for x,y in zip(L,R)]
    json.dump(L,open('/tmp/w7/rva/names.json','w'),ensure_ascii=False)
    s=[x for x in L if not x['c'] and not x['a']]
    print(len(ALL),'names',len(L),'sentences; refused',sum(x['c'] for x in L),'asked',sum(bool(not x['c'] and x['a']) for x in L),'silent',len(s),'| without the spelling silent',sum(not x['b'] for x in L), '| worse with than without',sum(x['b'] and not x['c'] and not x['a'] for x in L))
    for x in s: print('SILENT',x['g'],x['l'],x['en'],x['own'],'|',x['f'])
