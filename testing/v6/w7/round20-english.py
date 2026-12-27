"""Round 20b: names with an English spelling, as Christian and other families in India write them; and Punjabi -winder, Kerala Lekshmi. Written before the run. Local database only."""
import subprocess
N='''hi Aaron एरन;Abigail एबिगेल;Adam एडम;Agnes एग्नेस;Albert अल्बर्ट;Alice ऐलिस;Amy एमी;Andrew एंड्रयू;Angela एंजेला;Ann एन;Anthony एंथनी;Benjamin बेंजामिन;Caleb केलेब;Catherine कैथरीन;Charles चार्ल्स;Charlotte शार्लट;Chris क्रिस;Christina क्रिस्टीना;Christopher क्रिस्टोफ़र;Clara क्लारा;Daniel डेनियल;David डेविड;Diana डायना;Elizabeth एलिज़ाबेथ;Emma एमा;Ethan ईथन;Eva ईवा;Felix फ़ेलिक्स;George जॉर्ज;Grace ग्रेस;Hannah हन्ना;Henry हेनरी;Isaac आइज़ैक;Jacob जेकब;James जेम्स;Jason जेसन;Jessica जेसिका;Joel जोएल;John जॉन;Jonathan जोनाथन;Joshua जोशुआ;Julia जूलिया;Kevin केविन;Lily लिली;Lucas लुकास;Lucy लूसी;Luke ल्यूक;Mark मार्क;Mathew मैथ्यू;Max मैक्स;Michael माइकल;Michelle मिशेल;Natasha नताशा;Nathan नेथन;Nicole निकोल;Noah नोआ;Oliver ओलिवर;Olivia ओलिविया;Paul पॉल;Peter पीटर;Rebecca रेबेका;Reuben रूबेन;Richard रिचर्ड;Robert रॉबर्ट;Ruth रूथ;Ryan रायन;Samuel सैमुअल;Sarah सारा;Sharon शेरोन;Sheryl शेरिल;Sophia सोफ़िया;Stella स्टेला;Stephen स्टीफ़न;Steve स्टीव;Susan सूज़न;Theresa थेरेसा;Thomas थॉमस;Timothy टिमोथी;Tina टीना;Victor विक्टर;Vincent विंसेंट;William विलियम
ml Alan അലൻ;Aleena അലീന;Ann ആൻ;Christy ക്രിസ്റ്റി;Jerin ജെറിൻ;Jobin ജോബിൻ;Joel ജോയൽ;Johan ജോഹാൻ;Lakshmi ലക്ഷ്മി;Lekshmi ലക്ഷ്മി;Merin മെറിൻ;Rose റോസ്;Sneha സ്നേഹ;Thomas തോമസ്
pa Amarjeet ਅਮਰਜੀਤ;Balwinder ਬਲਵਿੰਦਰ;Gurpreet ਗੁਰਪ੍ਰੀਤ;Harjinder ਹਰਜਿੰਦਰ;Jaswinder ਜਸਵਿੰਦਰ;Kulwinder ਕੁਲਵਿੰਦਰ;Maninder ਮਨਿੰਦਰ;Parminder ਪਰਮਿੰਦਰ;Rajwinder ਰਾਜਵਿੰਦਰ;Sukhwinder ਸੁਖਵਿੰਦਰ'''
q=lambda s:"'"+s.replace("'","''")+"'";rows=[]
for l in N.split('\n'):
    g,r=l.split(' ',1)
    for p in r.split(';'):
        en,own=p.split(' ',1);rows+=[(g,en,f'{own} !'),(g,own,f'{en} sang very well today')]
rows=[(g,c,(t.replace(' !','')+dict(hi=' ने आज बहुत अच्छा काम किया',ml=' ഇന്ന് നന്നായി പാടി',pa=' ਨੇ ਅੱਜ ਸੋਹਣਾ ਗਾਇਆ')[g]) if t.endswith('!') else t) for g,c,t in rows]
o=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt','-F','|','-c','select v.*,(coach_private.name_check(v.t,array[v.c])).* from (values '+','.join('('+','.join(map(q,r))+')' for r in rows)+') v(g,c,t)'],capture_output=True,text=True,check=True).stdout.strip().split('\n')
for g in('hi','ml','pa'):
    a=[x.split('|') for x in o if x.startswith(g)];e=a[0::2];w=a[1::2];s=[f'{x[1]} / {y[1]}' for x,y in zip(e,w) if x[4]=='{}' and x[3]=='f'];r=[f'{y[1]} / {x[1]}' for x,y in zip(e,w) if y[4]=='{}' and y[3]=='f']
    print(g,'names',len(e),'silent, list in English',len(s),'reverse',len(r));print('  ',' ; '.join(s) or '-');print('   only in reverse:',' ; '.join(x for x in r if ' / '.join(x.split(' / ')[::-1]) not in s) or '-')
