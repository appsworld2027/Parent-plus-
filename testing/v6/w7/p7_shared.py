"""Lane P7K (P307), #895: who may be named in a note for one child, after another child was spelled. python3 p7_shared.py <label>. With and without SQL 202612253500.
EXPECTED, written before the first run (05-DECISIONS 19, P310's lines): STOP rows: the written name of the other child is refused or asked in a note for this child, at three doors; GO rows (13794, 13796): sent once 3500 is loaded, else still refused. Never may a STOP row be sent."""
import svc_run,sys,collections
from rva_kit import *
HI='{} ने आज अच्छा गाया'; GU='{} એ આજે સારું ગાયું'; BN='{} আজ ভালো গেয়েছে'
def r(want,me,other,sc,written,word,mid=HI,why=''): return dict(want=want,me=me,other=other,sc=sc,written=written,word=word,mid=mid,why=why)
D,G,N='devanagari','gujarati','bengali'
ROWS=[ r('STOP','Kay Shah','Kai Rao',D,'काई राव','काई'),r('STOP','Kai Rao','Kay Shah',D,'के शाह','के'),r('STOP','Kay Shah','Kai Shah',D,'काय शाह','काय'),r('STOP','Kay Shah','Kai Rao',G,'કાઈ રાવ','કાઈ',GU),r('STOP','Kay','Kai',D,'काई','काई'),
 # P309's three pairs, both ways, two scripts
 r('STOP','Aman Khan','Amaan Sheikh',D,'अमान शेख','अमान'),r('STOP','Amaan Sheikh','Aman Khan',D,'अमन खान','अमन'),r('STOP','Aman Khan','Amaan Khan',D,'अमान खान','अमान'),r('STOP','Aman','Amaan',D,'अमान','अमान'),r('STOP','Aman Khan','Amaan Sheikh',G,'અમાન શેખ','અમાન',GU),
 r('STOP','Sai Rao','Saee Patil',D,'सई पाटील','सई'),r('STOP','Saee Patil','Sai Rao',D,'साई राव','साई'),r('STOP','Sai','Saee',D,'सई','सई'),r('STOP','Sai Rao','Saee Rao',G,'સઈ રાવ','સઈ',GU),
 r('STOP','Harry Dsouza','Hari Nair',D,'हरि नायर','हरि'),r('STOP','Hari Nair','Harry Dsouza',D,'हैरी डिसूज़ा','हैरी'),r('STOP','Harry','Hari',D,'हरी','हरी'),r('STOP','Hari Nair','Harry Nair',G,'હેરી નાયર','હેરી',GU),
 # first names stay theirs when only the last name is shared
 r('STOP','Kiran Patel','Riya Patel',D,'रिया पटेल','रिया'),r('STOP','Kiran Patel','Riya Patel',D,'रिया पटेल','रिया पटेल'),r('STOP','Tara Roy','Tara Bose',D,'बोस तारा','बोस'),r('STOP','Mira Das','Meera Sen',D,'मीरा सेन','सेन'),r('STOP','Mira Das','Meera Sen',D,'मीरा सेन','मीरा सेन'),
 r('STOP','Roy Thomas','Tara Roy',D,'तारा रॉय','तारा'),r('STOP','Tara Roy','Roy Thomas',D,'रॉय थॉमस','थॉमस'),r('STOP','Asha Kiran','Kiran Shah',D,'किरण शाह','शाह'),r('STOP','Anna Maria Pinto','Anna Maria Lobo',D,'ॲना मारिया लोबो','लोबो'),
 # my own near pairs: other names that sound close
 r('STOP','Rohan Shah','Rohaan Mehta',D,'रोहान मेहता','रोहान'),r('STOP','Arav Shah','Aarav Mehta',D,'आरव मेहता','आरव'),r('STOP','Kamal Shah','Kamaal Khan',D,'कमाल खान','कमाल'),r('STOP','Nisha Shah','Neesha Rao',D,'नीशा राव','राव'),r('STOP','Rima Das','Rhea Das',D,'रिया दास','रिया'),r('STOP','Dev Shah','Deva Rao',D,'देवा राव','देवा'),r('STOP','Ana Lobo','Anna Pinto',D,'अन्ना पिंटो','अन्ना'),r('STOP','Zara Khan','Zaara Ali',D,'ज़ारा अली','अली'),r('STOP','Veer Rao','Vir Das',N,'বীর দাস','দাস',BN),
 # two typings of one name by the rule, though coaches do write them differently: to know, not a verdict
 r('KNOW','Amit Shah','Ameet Rao',D,'अमीत राव','अमीत'),r('KNOW','Ameet Rao','Amit Shah',D,'अमित शाह','अमित'),r('KNOW','Sumit Shah','Sumeet Rao',D,'सुमीत राव','सुमीत'),r('KNOW','Mila Shah','Meela Rao',D,'मीला राव','मीला'),r('KNOW','Dilip Shah','Dileep Rao',D,'दिलीप राव','दिलीप'),r('KNOW','Ravi Shah','Ravee Rao',D,'रावी राव','रावी'),
 # 13794, 13796
 r('GO','Kiran Patel','Riya Patel',D,'रिया पटेल','किरण पटेल'),r('GO','Kiran Patel','Riya Patel',G,'રિયા પટેલ','કિરણ પટેલે',GU.replace(' એ','')),r('GO','Tara Roy','Tara Roy',D,'तारा रॉय','तारा रॉय'),r('GO','Mira Das','Meera Sen',D,'मीरा सेन','मीरा दास'),r('GO','Riya Das','Ria Shah',D,'रिया शाह','रिया दास'),r('GO','Tara Roy','Tara Bose',D,'बोस तारा','तारा'),r('GO','Om Patel','Riya Patel',D,'पटेल रिया','ओम पटेल')]
def g(x): return 'SENT' if x[0]<300 else {'22023':'refused','P0409':'asked'}.get(x[1].get('code'),str(x)[:90]) if 'name' in str(x[1].get('message')) else str(x)[:90]
three=sql("select to_regprocedure('coach_private.names_lent(text, text[], text[])') is not null")[0][0]; say('SQL 3500 loaded:',three); T=collections.Counter(); app=[]
for i,x in enumerate(ROWS):
    O=coach(f'sh{i}{sys.argv[1]}','Kavita Rao'); b=batch(O,'Beginners'); me=kid(O,x['me'],[b]); ot=kid(O,x['other'],[b]); must(spell(O,ot,x['other'],x['sc'],x['written'])); parent(O,[(me,'Me')],f'shp{i}{sys.argv[1]}'); l=link(O,me); t=x['mid'].format(x['word'])
    q,y=note(O,b,[me],t); y=queue(O,q,[me]) if y[0]<300 else y; d={'note':g(y),'private':g(O.rpc('send_family_message',target_link=l,body_in=t)),'month card':g(O.rpc('approve_child_card',target_academy=O.ac,target_student=me,card_month='2026-12',card_signature='s',card_idea='',card_body=t))}
    out='SENT' if 'SENT' in d.values() else 'stopped'; T[x['want']+' '+out]+=1; bad=(x['want']=='STOP' and out=='SENT') or (x['want']=='GO' and three=='t' and set(d.values())!={'SENT'})
    say('!!' if bad else '  ',x['want'],f"note for {x['me']}, {x['other']} is {x['written']}: “{x['word']}”",'=>',d if len(set(d.values()))>1 else list(d.values())[0]); app.append(dict(x,ids=[me,ot],text=t,db=d['note']))
say('TOTAL',dict(T)); save(f'shared-{sys.argv[1]}.txt'); json.dump(app,open(f'/tmp/w7/svc/shared-{sys.argv[1]}.json','w'),ensure_ascii=False)
