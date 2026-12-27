# -*- coding: utf-8 -*-
"""Lane SXB: 40 and more fresh names of all communities, in none of the older lists ("check" looks BEFORE the first run), with the coach's own spelling and the usual endings (as svc_fresh.py).
EXPECTED: with the spelling saved every sentence is refused or asked, none silent. "lists" runs also the 108 names of rva_names.py, the 62 of svc_fresh.py and those of round19-names.py and round23-names.py in the same way."""
import sys,json,subprocess,re,glob
sys.dont_write_bytecode=True
import rva_names as R, svc_fresh as V
NEW='''hi Chandrakala चंद्रकला;Dushyant दुष्यंत;Phoolmati फूलमती;Girdhari गिरधारी;Tikaram टीकाराम;Ambrose एम्ब्रोस;Ignatius इग्नेशियस;Thaddeus थैडियस;Gwendolyn ग्वेंडोलिन;Rafael राफ़ेल;Tehmina तहमीना;Kunga कुंगा;Phuntsok फुंटसोक;Lalruati लालरुआती;Wangchuk वांगचुक
mr Yesubai येसूबाई;Kondiba कोंडिबा;Ashlesha आश्लेषा
gu Kanchanben કંચનબેન;Vrajlal વ્રજલાલ;Mansukh મનસુખ;Jhaverchand ઝવેરચંદ
pa Kirpal ਕਿਰਪਾਲ;Mohinder ਮੋਹਿੰਦਰ;Bikramjit ਬਿਕਰਮਜੀਤ
bn Debolina দেবলীনা;Rituparno ঋতুপর্ণ;Tapati তপতী;Mrittika মৃত্তিকা
ta Poongodi பூங்கொடி;Kannagi கண்ணகி;Vetrimaran வெற்றிமாறன்;Thirumalai திருமலை
ml Kochurani കൊച്ചുറാണി;Velayudhan വേലായുധൻ;Mariamma മറിയാമ്മ
te Pullaiah పుల్లయ్య;Mallikarjuna మల్లికార్జున;Yadamma యాదమ్మ
kn Puttamma ಪುಟ್ಟಮ್ಮ;Siddalingaiah ಸಿದ್ದಲಿಂಗಯ್ಯ;Channabasava ಚನ್ನಬಸವ
ur Zubeda زبیدہ;Sikandar سکندر;Mehrunnisa مہرالنساء'''
ALL=R.rows(NEW,'fresh40')
def older(f):
    s=open(R.__file__.replace('rva_names.py',f),encoding='utf8').read(); s=s[s.index("N='''")+5:]; s=s[:s.index("'''")]; o=[]
    for l in s.split('\n'):
        la='hi'
        if f=='round23-names.py': g,l=l.split(' ',1); la=g.split('-')[-1]
        o+=[(f[:7],la,*p.split(' ',1)) for p in l.split(';')]
    return o
def judge(A):
    L=[]
    for g,l,en,own in A:
        for f in [own]+R.ends(l,own): L.append(dict(g=g,l=l,en=en,own=own,f=f,t=R.MID[l].format(f)))
        for t in (own,own+'.','“'+own+'”','#'+own,own+','+own): L.append(dict(g=g,l=l,en=en,own=own,f=t,t=t))
    r=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt'],input="select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask,'b',cardinality(o.ask)>0 or o.certain) order by i) from jsonb_array_elements($j$"+json.dumps(L,ensure_ascii=False)+"$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t',array[x->>'en',x->>'own']) n, coach_private.name_check(x->>'t',array[x->>'en']) o;",capture_output=True,text=True,check=True).stdout
    [x.update(c=y['c'],a=y['a'],b=y['b']) for x,y in zip(L,json.loads(r))]; return L
if __name__=='__main__':
    H='/home/user/Parent-plus-/'; W='/tmp/w7/w36/'
    if 'check' in sys.argv:
        T=''
        for f in glob.glob(H+'testing/v6/w7/*')+glob.glob(W+'testing/v6/w7/*')+glob.glob(W+'tests/*')+glob.glob(W+'src/shared/*.ts')+glob.glob(W+'supabase/candidates/*names*'):
            if 'sxb' in f: continue
            try: T+=open(f,encoding='utf8').read()+'\n'
            except (IsADirectoryError,UnicodeDecodeError): pass
        print(len(ALL),'names; already in an older list:',[(en,own) for g,l,en,own in ALL if re.search(rf'\b{en}\b',T,re.I) or own in T]); sys.exit()
    o=[];every=[]
    for n,A in (('108 of rva_names.py',R.ALL),('62 of svc_fresh.py',V.ALL),('round19-names.py',older('round19-names.py')),('round23-names.py',older('round23-names.py')),('fresh, this round',ALL)):
        L=judge(A); every+=L; s=[x for x in L if not x['c'] and not x['a']]
        o.append(f"{n}: {len(A)} names, {len(L)} sentences; refused {sum(x['c'] for x in L)}, asked {sum(bool(not x['c'] and x['a']) for x in L)}, silent {len(s)} | without the spelling silent {sum(not x['b'] for x in L)} | worse with than without {sum(x['b'] and not x['c'] and not x['a'] for x in L)}")
        o+=[f"SILENT {x['l']} {x['en']} {x['own']} | {x['f']}" for x in s]
    json.dump(every,open('/tmp/w7/sxb/names.json','w'),ensure_ascii=False); print('\n'.join(o)); open('/tmp/w7/sxb/names.txt','w').write('\n'.join(o)+'\n')
