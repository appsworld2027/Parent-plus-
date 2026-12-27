"""Round 17: a third list of common children's names, written in one go before any run: list typed in English, message in the coach's script, and the reverse. Local database only."""
import subprocess,sys
N='''hi Aarohi आरोही;Advait अद्वैत;Aditi अदिति;Anvi अन्वी;Atharva अथर्व;Avni अवनी;Bhavesh भावेश;Chaitanya चैतन्य;Darsh दर्श;Eklavya एकलव्य;Gauri गौरी;Harshita हर्षिता;Ishita इशिता;Jatin जतिन;Kanishka कनिष्का;Lavanya लावण्या;Madhav माधव;Navya नव्या;Ojas ओजस;Parth पार्थ;Rudra रुद्र;Saanvi सान्वी;Samarth समर्थ;Shaurya शौर्य;Shreya श्रेया;Tanishq तनिष्क;Tejas तेजस;Vihaan विहान;Yuvraj युवराज;Zoya ज़ोया;Aryan आर्यन;Pihu पीहू
gu Dhwani ધ્વનિ;Hetvi હેત્વી;Jainil જૈનિલ;Kavya કાવ્યા;Mahi માહી;Nisarg નિસર્ગ;Pooja પૂજા;Vraj વ્રજ;Heer હીર;Smit સ્મિત
ta Aadhira ஆதிரா;Bharath பரத்;Deepika தீபிகா;Ezhil எழில்;Gokul கோகுல்;Ilakkiya இலக்கியா;Janani ஜனனி;Kathir கதிர்;Madhumitha மதுமிதா;Nithya நித்யா;Oviya ஓவியா;Pradeep பிரதீப்;Sanjay சஞ்சய்;Thamizh தமிழ்;Vignesh விக்னேஷ்;Yazhini யாழினி
te Aadya ఆద్య;Charan చరణ్;Harika హారిక;Lohith లోహిత్;Manasa మానస;Sahithi సాహితి;Tharun తరుణ్;Vaishnavi వైష్ణవి
kn Bhoomika ಭೂಮಿಕಾ;Chirag ಚಿರಾಗ್;Nandini ನಂದಿನಿ;Prajwal ಪ್ರಜ್ವಲ್;Sinchana ಸಿಂಚನ;Tejaswini ತೇಜಸ್ವಿನಿ
ml Adwaith അദ്വൈത്;Devika ദേവിക;Gayathri ഗായത്രി;Niranjan നിരഞ്ജൻ;Sreehari ശ്രീഹരി;Vaiga വൈഗ
bn Ananya অনন্যা;Arnab অর্ণব;Debasmita দেবস্মিতা;Ishaan ঈশান;Moumita মৌমিতা;Rupsha রূপসা;Sourav সৌরভ;Tiyasha তিয়াশা;Srijan সৃজন
pa Gurleen ਗੁਰਲੀਨ;Harman ਹਰਮਨ;Jasleen ਜਸਲੀਨ;Manveer ਮਨਵੀਰ;Simran ਸਿਮਰਨ;Tegbir ਤੇਗਬੀਰ'''
SAY=dict(hi='आज {} ने बहुत अच्छा काम किया',gu='આજે {} નું ચિત્ર સરસ હતું',ta='இன்று {} நன்றாக பாடினார்',te='ఈ రోజు {} బాగా పాడారు',kn='ಇಂದು {} ಚೆನ್ನಾಗಿ ಹಾಡಿದರು',ml='ഇന്ന് {} നന്നായി പാടി',bn='আজ {} খুব ভালো গেয়েছে',pa='ਅੱਜ {} ਨੇ ਸੋਹਣਾ ਗਾਇਆ')
q=lambda s:"'"+s.replace("'","''")+"'";rows=[]
for l in N.split('\n'):
    lang,rest=l.split(' ',1)
    for p in rest.split(';'):
        en,own=p.split(' ',1);rows+=[(lang,'English list',en,SAY[lang].format(own)),(lang,'own-script list',own,f'{en} sang very well today')]
sql='select v.*,(coach_private.name_check(v.t,array[v.c])).* from (values '+','.join('('+','.join(map(q,r))+')' for r in rows)+') v(l,d,c,t)'
o=subprocess.run(['psql','-h','/tmp','-p','55432','-U','postgres','-qAt','-F','|','-c',sql],capture_output=True,text=True,check=True).stdout.strip().split('\n')
silent=[x for x in o if x.endswith('|f|{}')]
for d in('English list','own-script list'):print(d,'lines',sum(f'|{d}|' in x for x in o),'silent',sum(f'|{d}|' in x for x in silent))
print(*silent,sep='\n')
