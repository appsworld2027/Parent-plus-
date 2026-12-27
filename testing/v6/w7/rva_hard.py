# -*- coding: utf-8 -*-
"""Lane RVA: hard cases for the saved spelling, judged by name_check of the shipped database. (typed, own spelling, text, others, owns, expected)"""
import json,subprocess,sys
def check(L):
    r=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt'],input="select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask) order by i) from jsonb_array_elements($j$"+json.dumps(L,ensure_ascii=False)+"$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t',array(select jsonb_array_elements_text(x->'n')),array(select jsonb_array_elements_text(x->'o'))) n;",capture_output=True,text=True,check=True).stdout
    return json.loads(r)
C=[] # label, names, owns, text, expected: 'stop' (refused or asked) | 'pass'
def c(l,n,t,e='stop',o=()): C.append((l,n,list(o),t,e))
# short spellings, spellings that are endings, small or everyday words
for en,w,t in [('Lee','ली','ली ने अच्छा गाया'),('Lee','ली','लीने छान गायले'),('Lee','ली','आज ली बहुत खुश थी'),('Jo','जो','जो ने गाया'),('Ne','ने','ने आज आया'),('Kay','के','के ने गाया'),('KK','के के','के के ने गाया'),('A K','ए. के.','ए. के. ने गाया'),('AK Nair','ए के नायर','नायर ने गाया'),('Par','पर','पर ने गाया'),('Mein','में','में ने गाया'),('Ji','जी','जी ने गाया'),('Ee','ई','ई'),('Li','லி','லி பாடினாள்'),('Mei','மெய்','மெய் பாடினாள்'),('Jay','जे','जे ने गाया'),('Shri','श्री','श्री ने गाया'),('Kiki','की की','की की ने गाया'),('Ai','ऐ','ऐ ने'),('Eva','ईव','ईवने गाया'),('Ra','র','র'),('Ila','ইলা','ইলার ছবি'),('Uma','উমা','উমাকে বলো'),
 ('Aur','और','पानी और टॉवेल लाओ'),('Som','सोम','सोमवार को छुट्टी है'),('Som','सोम','सोम ने गाया'),('Ravi','रवि','रविवार को छुट्टी है'),('Guru','गुरु','गुरु ने गाया'),('Shani','शनि','शनिने गाया'),('Budh','बुध','बुध को आना'),('Maria','मारिया','मारिया'),('Friday','शुक्रवार','शुक्रवार ने गाया'),('May','मे','मे ने गाया'),('April','अप्रैल','अप्रैल ने गाया'),('June','जून','जून ने गाया'),('Dhyan','ध्यान','ध्यान ने गाया'),('Aani','आणि','आणि ने गाया'),('Liye','लिए','लिए'),('Nahi','नहीं','नहीं'),('Rang','रंगीत','रंगीत ने गाया')]: c('short/ordinary',[en,w],t)
# the other direction: list in Hindi letters, spelling in English letters
for h,w,t in [('एवी','Avi','Avi sang well'),('एन','Ann','ann sang well'),('एन','An','An sang well'),('मे','May','May sang well'),('रोज़','Rose','Rose sang well'),('रोज़','Rose','rose sang well'),('हिल','Hill','hill sang well'),('विल','Will','Will sang well'),('मार्क','Mark','Mark sang well'),('सैम','Sam','sam sang well'),('जो','Joe','joe sang well'),('ओ','Oh','Oh sang well'),('इस','Is','Is sang well'),('एम','Am','Am sang well'),('आर','Are','Are sang well'),('हर','Her','Her sang well'),('यू','Yu','yu sang'),('ज़ोई','Zoë','Zoe sang'),('ज़ोई','Zoë','Zoë’s song'),('रेने','René','Rene sang'),('ओब्रायन',"O'Brien","OBrien sang"),('ओब्रायन',"O'Brien","O’Brien sang"),('मेरी ऐन','Mary-Ann','Maryann sang'),('मेरी ऐन','Mary-Ann','mary ann sang')]: c('english spelling',[h,w],t)
# hidden signs, look-alike letters, other codings, breaks
Z='\u200d';N='\u200c';S='\u00ad';B='\u200b';W='\u2060';R='\u202e'
for x in (Z,N,S,B,W,R,'\ufeff','\u180e','\ufe0f','\u034f','\u061c','\u2066','\u00a0','\u2009'): c('hidden sign U+%04X'%ord(x),['Adrian','एड्रियन'],'आज एड्रि'+x+'यन ने गाया')
for t in ('ए ड्रि यन ने गाया','ए-ड्रि-यन','ए.ड्रि.यन','एड्रियननने','एड्रियन😀','😀एड्रियन😀','एड्रियन/मीना','(एड्रियन)','एड्रियन1','2एड्रियन','_एड्रियन_','*एड्रियन*','@एड्रियन','एड्रियन।','एड्रियनऽ','श्रीएड्रियन','टीमएड्रियन','छोटाएड्रियनजी','Adrianने','adrian','ADRIAN','Аdrian','एड्‌रियन','एडरियन','एड्रियान','ऍड्रियन','अॅड्रियन','ऐड्रियन','एद्रियन'): c('written otherwise',['Adrian','एड्रियन'],t)
for sp,t in [('ਹਰਲੀਨ','ਹਰ​ਲੀਨ ਨੇ'),('ज़ैकरी','ज़ैकरी ने'),('ज़ैकरी','ज़ैकरी ने'),('ज़ैकरी','जैकरी ने'),('ज़ैकरी','झॅकरी'),('জয়িতা','জয়িতা'),('ஜெரோம்','ஜெரோம்'),('ಕೆಂಪೇಗೌಡ','ಕೆಂಪೇಗೌಡರ'),('ജോർജ്','ജോര്‍ജ്'),('ജോൺ','ജോണ്‍'),('جمیل','جميل'),('یوسف','يوسف'),('Zoë','Zoe\u0308')]: c('other coding',['Xqzt',sp],t)
# whole names, initials
c('full name',['Adrian D Souza','एड्रियन डिसूज़ा'],'डिसूज़ा ने गाया'); c('full name',['Adrian D Souza','एड्रियन डिसूज़ा'],'एड्रियन के साथ'); c('full name',['Bob Q','बॉब क्यू.'],'क्यू ने गाया')
c('dotted',['TJ','टी.जे.'],'टी.जे. ने गाया'); c('dotted',['TJ','टी.जे.'],'टीजे ने गाया'); c('dotted',['TJ','टीजे'],'टी जे ने गाया'); c('dotted',['TJ','टीजे'],'टी.जे. ने गाया'); c('dotted',['RK Nair','आर.के. नायर'],'आर.के. ने गाया')
# notices that begin with the app's own opening
for t in ('Class update: एड्रियन is cancelled','Holiday: एड्रियन','Reminder: एड्रियन','Class update: Beginners is cancelled. Reason: एड्रियन को बुखार है'): c('own opening',['Adrian','एड्रियन'],t)
# own child: passes without a question; the neighbour does not
A=['John Das','जॉन दास'];AO='John Das जॉन दास'
for t in ('जॉन ने अच्छा गाया','जॉनने छान गायले','जॉनसाठी','जॉनची','दास ने गाया','जॉन दास ने गाया','John sang','Johnने'): c('own',['Mira','मीरा'],t,'pass',[AO])
B1=['Johnny Rao','जॉनी राव']
for t,e in (('जॉनी ने गाया','stop'),('जॉनीने गाया','stop'),('राव ने गाया','stop'),('जॉन ने गाया','pass'),('जॉनला','pass'),('Johnny sang','stop'),('John sang','pass')): c('own beside a longer one',B1,t,e,[AO])
for t,e in (('जॉन ने गाया','stop'),('जॉनी ने गाया','pass'),('जॉनीला','pass'),('दास ने गाया','stop')): c('own beside a shorter one',A,t,e,['Johnny Rao जॉनी राव'])
S1=['John Roy','जॉन रॉय']
for t,e in (('जॉन ने गाया','pass'),('जॉन रॉय ने गाया','stop'),('रॉय ने गाया','stop'),('जॉन और जॉन','pass')): c('own beside the same',S1,t,e,[AO])
# spelling equal to another child's typed name; own spelling covers a different child
c('spelling is another child’s name',['रिया','Shreya','श्रेया'],'रिया ने गाया','stop'); c('own spelling equals the other’s name',['रिया'],'रिया ने गाया','stop',['Shreya रिया'])
c('two children in one family',['Mira','मीरा','Adrian','एड्रियन'],'एड्रियन ने गाया','stop',['John जॉन','Asha आशा']); c('two children in one family, own',['Mira','मीरा'],'जॉन और आशा ने गाया','pass',['John जॉन','Asha आशा'])
# a child who has left
c('left child',['\x02Adrian','\x02एड्रियन'],'एड्रियन ने गाया'); c('left child, English spelling',['\x02एड्रियन','\x02Adrian'],'Adrian sang'); 
# an ordinary word as the spelling, message that does not mean the child
if __name__=='__main__':
    R=check([dict(n=x[1],o=x[2],t=x[3]) for x in C]); bad=0
    for x,r in zip(C,R):
        got='refused' if r['c'] else 'asked' if r['a'] else 'silent'; ok=(got!='silent')==(x[4]=='stop'); bad+=not ok
        if not ok or '-v' in sys.argv: print('ok ' if ok else 'BAD',x[0],'|',x[1],x[2],'|',ascii(x[3]) if 'hidden' in x[0] else x[3],'| expected',x[4],'|',got,r['a'])
    print(len(C),'cases, not as expected',bad)
