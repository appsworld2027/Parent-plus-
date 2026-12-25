# -*- coding: utf-8 -*-
"""Lane SVC: 60 fresh names of all communities, in none of the older lists (checked by svc_fresh.py check BEFORE the first run), typed in English, with the coach's own spelling and the usual endings.
EXPECTED: with the spelling saved every sentence is refused or asked, none silent; no sentence that was caught without the spelling is silent with it. Only the names written here before the run count."""
import sys,json,subprocess,re,glob
sys.dont_write_bytecode=True
import rva_names as R
NEW='''hi Bhupendra भूपेंद्र;Kaushalendra कौशलेंद्र;Ujjwala उज्ज्वला;Brijnandan बृजनंदन;Gajanan गजानन;Shailendra शैलेंद्र;Mandakini मंदाकिनी;Trilochan त्रिलोचन;Cedric सेड्रिक;Tatiana तातियाना;Beaumont ब्यूमोंट;Rustomji रुस्तमजी;Jamshedji जमशेदजी;Tshering छेरिंग;Pynshngain पिंशनगेन;Lalthanpuii लालथनपुई;Mushtaq मुश्ताक़;Ghazala ग़ज़ाला
mr Dnyanoba ज्ञानोबा;Bhagwat भागवत;Hirkani हिरकणी;Rakhamabai रखमाबाई;Muktabai मुक्ताबाई;Sopan सोपान;Philippa फिलिपा
gu Bhanumati ભાનુમતી;Hasmukh હસમુખ;Ushma ઉષ્મા;Rutvij ઋત્વિજ;Parsottam પરસોત્તમ;Kokila કોકિલા
pa Harsimran ਹਰਸਿਮਰਨ;Baljeet ਬਲਜੀਤ;Nimrat ਨਿਮਰਤ;Udham ਊਧਮ;Gurbachan ਗੁਰਬਚਨ
bn Shirshendu শীর্ষেন্দু;Malabika মালবিকা;Subhasree শুভশ্রী;Basabdatta বাসবদত্তা;Prosenjit প্রসেনজিৎ;Sharmistha শর্মিষ্ঠা;Zubaida জুবাইদা
ta Thenmozhi தேன்மொழி;Sivagami சிவகாமி;Muthuvel முத்துவேல்;Malarvizhi மலர்விழி;Nedunchezhiyan நெடுஞ்செழியன்;Arokiasamy ஆரோக்கியசாமி
ml Thankachan തങ്കച്ചൻ;Kunjumol കുഞ്ഞുമോൾ;Devassy ദേവസ്സി;Pathumma പാത്തുമ്മ;Eapen ഈപ്പൻ
te Narasimhulu నరసింహులు;Alekhya అలేఖ్య;Sambasiva సాంబశివ
kn Basavaraj ಬಸವರಾಜ;Sharadamma ಶಾರದಮ್ಮ;Gangadhar ಗಂಗಾಧರ
ur Shagufta شگفتہ;Waheeda وحیدہ'''
ALL=R.rows(NEW,'fresh')
if __name__=='__main__':
    H='/home/user/Parent-plus-/'; W='/tmp/w7/w33/'
    if 'check' in sys.argv:
        T=''; 
        for f in glob.glob(H+'testing/v6/w7/*')+glob.glob(W+'tests/*')+glob.glob(W+'src/shared/*.ts')+glob.glob(W+'supabase/candidates/*names*'):
            if 'svc_fresh' in f: continue
            try: T+=open(f,encoding='utf8').read()+'\n'
            except (IsADirectoryError,UnicodeDecodeError): pass
        old=[(en,own) for g,l,en,own in ALL if re.search(rf'\b{en}\b',T,re.I) or own in T]; print(len(ALL),'names; already in an older list:',old); sys.exit()
    L=[]
    for g,l,en,own in ALL:
        for f in [own]+R.ends(l,own): L.append(dict(g=g,l=l,en=en,own=own,f=f,t=R.MID[l].format(f)))
        for t in (own,own+'.','“'+own+'”','#'+own,own+','+own): L.append(dict(g=g,l=l,en=en,own=own,f=t,t=t))
    r=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt'],input="select jsonb_agg(jsonb_build_object('c',n.certain,'a',n.ask,'b',cardinality(o.ask)>0 or o.certain) order by i) from jsonb_array_elements($j$"+json.dumps(L,ensure_ascii=False)+"$j$::jsonb) with ordinality u(x,i), coach_private.name_check(x->>'t',array[x->>'en',x->>'own']) n, coach_private.name_check(x->>'t',array[x->>'en']) o;",capture_output=True,text=True,check=True).stdout
    Q=json.loads(r); [x.update(c=y['c'],a=y['a'],b=y['b']) for x,y in zip(L,Q)]
    json.dump(L,open('/tmp/w7/svc/fresh.json','w'),ensure_ascii=False)
    s=[x for x in L if not x['c'] and not x['a']]; o=[]
    o.append(f"{len(ALL)} names {len(L)} sentences; refused {sum(x['c'] for x in L)} asked {sum(bool(not x['c'] and x['a']) for x in L)} silent {len(s)} | without the spelling silent {sum(not x['b'] for x in L)}, whole names silent without it {sorted({x['en'] for x in L}-{x['en'] for x in L if x['b']})} | worse with than without {sum(x['b'] and not x['c'] and not x['a'] for x in L)}")
    o+=[f"SILENT {x['l']} {x['en']} {x['own']} | {x['f']}" for x in s]; print('\n'.join(o)); open('/tmp/w7/svc/fresh.txt','w').write('\n'.join(o)+'\n')
