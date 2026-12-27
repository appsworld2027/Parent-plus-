"""Lane P7X (P307), QA-DEF-14963 and 14913, #899. python3 p7_emphasis.py <label>. With and without SQL 202612253600; compare the two files.
EXPECTED (written first): STOP rows: a hidden form of another child's name is asked about or refused, in a class message and in a note for one child. OWN rows go. EVERYDAY: ordinary sentences to a class with 40 usual names; every one that is newly asked about is a false alarm and is listed."""
import svc_run,sys,json,collections
from rva_kit import *
def lit(s): return "'"+s.replace("'","''")+"'"
def arr(a): return 'array['+','.join(lit(x) for x in a)+']::text[]'
def verdict(t,others,own=None):
    r=sql(f"select c.certain, array_to_string(c.ask,'/') from coach_private.name_check({lit(t)},{arr(others)},{arr([own]) if own else arr([])}) c")[0]; return 'refused' if r[0]=='t' else 'asked '+r[1] if r[1] else 'goes'
X='\x03'; out={}
print('name_check',sql("select md5(prosrc) from pg_proc where proname='name_check' and pronamespace='coach_private'::regnamespace")[0][0])
STOP=[('निशानेही छान गायले',['Nisha Rao'],None),('निशानेच गायले',['Nisha Rao'],None),('निशालाही आवडले',['Nisha Rao'],None),('निशाचीच वही',['Nisha Rao'],None),('निशानेही छान गायले',['Nisha Rao','निशा राव'],None),('ईशानेही छान गायले',['Isha Rao'],'Ishaan Shah'),('ईशानेही छान गायले',['Isha Rao','ईशा राव'],'Ishaan Shah'+X+'ईशान शाह'),
 ('देवीका छान नाच',['Devi Rao','देवी राव'],'Devika Shah'+X+'देविका शाह'),('देवीकाही नाच',['Devi Rao','देवी राव'],'Devika Shah'+X+'देविका शाह'),('कबीरनेही गायले',['Kabir Rao'],None),('मीराच आली',['Meera Rao'],None),('आशाही आली',['Asha Rao'],None),('अंशहि आया',['Ansh Rao'],None),('મીરાએજ ગાયું',['Meera Rao'],None),('નિશાનેય ગમ્યું',['Nisha Rao'],None),('કબીરેજ ગાયું',['Kabir Rao'],None),
 ('सुमीतनेही गायले',['Sumeet Rao','सुमीत राव'],'Sumit Shah'+X+'सुमित शाह'),('रविनाने गायले',['Ravina Rao'],'Ravi Shah'+X+'रवि शाह'),('रविनाही आली',['Ravina Rao'],'Ravi Shah'+X+'रवि शाह')]
# QA-DEF-14965, 14966 (P311): the child's own bare word is a classmate's too
STOP+=[(f'ऐन{e} छान गायले',['Ann Tara','ऐन तारा'],'Tanu Anne Nair'+X+'तनू ऐन नायर') for e in ('','शी','ने','ही','ला')]+[(f'अतुला{e} छान गायले',['Atula Sen','अतुला सेन','Atul Rao','अतुल राव','Atula Das','अतुला दास'],'Atula Roy'+X+'रॉय अतुला') for e in ('','ही','ने','नेही')]+[(f'रवि{e} छान गायले',['Ravi Rao','रवि राव'],'Sumit Ravi'+X+'सुमित रवि') for e in ('','सोबत','ही','ने','नेही','नेहीच')]+[('दीपको बुलाया',['Deepak Dev','Deepa Dev','देव दीपा','Deep Dipak Nair'],'Dip Dev'+X+'देव दीप'),('મનનાં ચિત્રો',['Manan','મનન','Minu Isha','મિનુ ઇશા'],'Man'+X+'મન')]
# QA-DEF-14981 (P311): Gujarati "only" and "too" behind an ending; and 14980 in Gujarati
STOP+=[(f'{w}{e} ગમ્યું',[n],None) for n,w in (('Isha Rao','ઇશાને'),('Maya Sen','માયાને'),('Raj Das','રાજને'),('Om Das','ઓમની')) for e in ('','જ','ય')]+[(f'રવિ{e} આવ્યો',['Ravi Rao','રવિ રાવ'],'Sumit Ravi'+X+'સુમિત રવિ') for e in ('','જ','ય','નેજ')]
OWN=[(f'सुमित{e} छान गायले',['Sumeet Rao','सुमीत राव'],'Sumit Shah'+X+'सुमित शाह') for e in ('ने','चा','ची','चे','साठी','पासून','जी','ला','ही','च','नेही','लाही','नेच','को','का','के','की','से')]+[(f'निशा{e} छान गायले',['Neesha Rao','नीशा राव'],'Nisha Shah'+X+'निशा शाह') for e in ('ने','नेही','ला','लाही','ची','साठी','ही','च')]+[(f'રિયા{e} સારું ગાયું',['Reeya Rao','રીયા રાવ'],'Riya Shah'+X+'રિયા શાહ') for e in ('એ','ને','નો','ની','નેય','એજ','માટે')]
CLASS='Aarav,Aditi,Aditya,Amit,Ananya,Anika,Arjun,Asha,Ayaan,Dev,Devi,Diya,Ishaan,Isha,Jai,Kabir,Kavya,Kiran,Krish,Lata,Manav,Maya,Meera,Mohan,Neha,Nisha,Om,Pari,Pooja,Raj,Ravi,Riya,Rohan,Saanvi,Sachin,Sam,Sara,Sunita,Tara,Uma'.split(',')
HI='आज सभी ने बहुत अच्छा गाया;कल भी क्लास चार बजे ही है;पाँच बजे ही आइए;यही गाना कल भी गाएँगे;सबको नया रंग भी मिला;नाच सीखने में मज़ा आया;आज ही फीस जमा कर दें;बीच में पानी पीने दें;सच में बहुत मेहनत की;मंच पर खड़े होकर बोले;कभी देर न करें, समय पर ही आएँ;वही किताब लाएँ;सही जवाब दिया;बच्चों ने खुद ही चित्र बनाया;रोज़ ही अभ्यास करें;आशा है सब ठीक हैं;बारिश में भी सब आए;दीवार पर ही चित्र लगाए;घर पर ही अभ्यास करें;तारा बनाकर ही रंग भरा;माया नहीं, मेहनत ही काम आती है;राज की बात यही है;किरण की तरह ही चमके;साहस ही जीत है;अब सब साथ ही गाएँगे'.split(';')
MR='आज सगळ्यांनीच छान चित्र काढले;उद्याच या;वेळेवरच या;आजही वर्ग चार वाजताच आहे;सर्वांनीही मदत केली;पाणीही आणा;घरीच सराव करा;रोजच सराव करा;पावसातही सगळे आले;मुलांनीच रंग निवडले;गाणेही शिकले;चित्रच छान आहे;फक्त पेन्सिलच आणा;पाचच मिनिटे उशीर;सोमवारीच फी द्या;शाळेतही हेच गाणे आहे;आईलाही सांगा;बाबांनाच द्या;मैदानावरच भेटू;तेच गाणे पुन्हा;खूपच छान;आताच निघा;नंतरच खा;रंगही आणा;कागदही आणा;निशाणही काढले;देवाचीच कृपा;तारेच काढले;आशाच सोडू नका;किरणेही काढली'.split(';')
GU='આજે બધાએ સરસ ગાયું;સમય પર આવજો;રોજ અભ્યાસ કરો;કાલેય વર્ગ છે;ઘરેય અભ્યાસ કરો;પાણીય લાવજો;ગાય અને ભેંસ દોર્યાં;વિજય મેળવ્યો;સાંજે પાંચ વાગ્યે આવજો;કાગળ લાવજો;બધાજ બાળકો આવ્યા;આજ ફી આપજો;મજા આવી હોય તો ફરી આવજો;સૂરજ દોર્યો;રાજય વિશે શીખ્યા;ચાય ન આપશો;જય બોલો;પરિચય આપ્યો;નિશાળેય ગાયું;હૃદય દોર્યું'.split(';')
T=collections.Counter()
for kind,rows in (('STOP',STOP),('OWN',OWN)):
    for t,o,own in rows: v=verdict(t,o,own); out[f'{kind}|{t}|{o}|{own}']=v; ok=(v!='goes')==(kind=='STOP'); T[kind+(' ok' if ok else ' DIFFERENT')]+=1; ok or print('!!',kind,t,o,(own or '').replace(X,' = '),'=>',v)
for lang,L in (('hi',HI),('mr',MR),('gu',GU)):
    for t in L: v=verdict(t,CLASS); out[f'EVERYDAY {lang}|{t}']=v; T[f'EVERYDAY {lang} '+v.split()[0]]+=1
print('TOTAL',dict(T)); json.dump(out,open(f'/tmp/w7/svc/emph-{sys.argv[1]}.json','w'),ensure_ascii=False)
