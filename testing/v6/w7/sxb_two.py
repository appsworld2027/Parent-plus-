"""Lane SXB, QA-DEF-13760 and its neighbours: children with one first name, twins, siblings, same full name, one spelled and one not; Hindi, Gujarati, Tamil, Bengali.
EXPECTED, written before the first run (05-DECISIONS section 19): what names only the child it is for (first name, last name, full name, with an ending) is SENT at the three doors without a question (S);
whatever names ANOTHER child, also only by the other's last name, is refused or asked, never silent (B). "?" = either is allowed by the decisions, only noted."""
import sxb_run
from rva_kit import *
SC=dict(hi='devanagari',gu='gujarati',ta='tamil',bn='bengali')
W=dict(hi=dict(mira='मीरा',das='दास',sen='सेन',roy='रॉय',tara='तारा',ria='रिया',shah='शाह',ne='ने',la='को',t='{} आज अच्छा गाया',**{'and':'और'}),
 gu=dict(mira='મીરા',das='દાસ',sen='સેન',roy='રોય',tara='તારા',ria='રિયા',shah='શાહ',ne='એ',la='ને',t='{} આજે સરસ ગાયું',**{'and':'અને'}),
 ta=dict(mira='மீரா',das='தாஸ்',sen='சென்',roy='ராய்',tara='தாரா',ria='ரியா',shah='ஷா',ne='வை',la='வுக்கு',t='{} இன்று நன்றாக பாடினார்',**{'and':'மற்றும்'}),
 bn=dict(mira='মীরা',das='দাস',sen='সেন',roy='রায়',tara='তারা',ria='রিয়া',shah='শাহ',ne='কে',la='র',t='{} আজ ভালো গেয়েছে',**{'and':'এবং'}))
EN=dict(mira='Mira',das='Das',sen='Sen',roy='Roy',tara='Tara',ria='Ria',shah='Shah')
def out(r): return 'S' if r[0]<300 else 'B' if (r[1] or {}).get('code') in ('22023','P0409') and 'name' in r[1]['message'] else str(r)
def how(r): return 'sent' if r[0]<300 else 'refused' if r[1]['code']=='22023' else 'asked' if r[1]['code']=='P0409' else str(r[1])
bad=0;N=0
def world(tag,la,kids,own,texts,links=None,unspelt=(),left=()):
    """kids: list of (first,last); own: index; texts: (expected, parts, why)"""
    global bad,N
    w=W[la]; O=coach(tag,'Kavita Rao'); b=batch(O,'Beginners'); K=[kid(O,f'{EN[f]} {EN[l]}',[b]) for f,l in kids]
    P=parent(O,[(K[i],EN[kids[i][0]]) for i in (links or [own])],tag+'p'); l=link(O,K[own])
    for i,(f,z) in enumerate(kids):
        if i not in unspelt: must(spell(O,K[i],f'{EN[f]} {EN[z]}',SC[la],f'{w[f]} {w[z]}'))
    say('==',tag,la,'| children',[f'{EN[f]} {EN[z]}'+(' (no spelling)' if i in unspelt else '') for i,(f,z) in enumerate(kids)],'| for',' '.join(EN[x] for x in kids[own]),'| linked',links or [own])
    for exp,parts,why in texts:
        x=''.join(w.get(p,EN.get(p[1:],p) if p[:1]=='@' else p) for p in parts); t=w['t'].format(x) 
        r=[('note',note(O,b,[K[own]],t)[1]),('private',O.rpc('send_family_message',target_link=l,body_in=t)),('card',O.rpc('approve_child_card',target_academy=O.ac,target_student=K[own],card_month='2026-12',card_signature='s',card_idea='',card_body=t))]
        g=[out(r_) for _,r_ in r]; want=[exp]*3 if len(exp)==1 else list(exp); N+=3; no=[f'{d}' for (d,_),a,e in zip(r,g,want) if e!='?' and a!=e]; bad+=len(no)
        asks=O.rpc('v6_words_to_ask',target_batch=b,target_student=K[own],said=t)[1]
        say('NOT AS EXPECTED '+','.join(no) if no else 'ok',exp,'|',x,'|',why,'|',' / '.join(how(r_) for _,r_ in r),'| asks',asks)
    sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'")
SP=' '
def std(o='das',other='sen'): return [('S',['mira',SP,'ne'],'own first name'),('S',['mira',SP,o],'own full name'),('S',['mira','la'],'own first + ending'),('S',[o],'own last name'),('B',[other],"other's last name alone"),('B',['mira',SP,other],"other's full name"),('B',['mira',SP,other,'la'],"other's full name + ending"),('B',['mira',SP,o,SP,'and',SP,'mira',SP,other],'both full'),('B',['mira',SP,'and',SP,other],"own first and other's last"),('B',['mira',SP,other+'!' if 0 else other,'.'],"other's full, full stop"),('B',['mira','other' and other],"other's full, no space")]
if __name__=='__main__':
    for la in W:
        world('a'+la,la,[('mira','das'),('mira','sen')],0,std())
        world('b'+la,la,[('mira','das'),('mira','sen')],1,std('sen','das')[:9])
        world('c'+la,la,[('mira','das'),('mira','sen'),('mira','roy')],0,std()[:9]+[('B',['roy'],'third child last'),('B',['mira',SP,'roy'],'third child full')])
        world('d'+la,la,[('mira','das'),('ria','das'),('mira','sen'),('ria','shah')],0,[('SSS',['mira'],'own'),('B?B',['ria'],'sibling first; the parent has both'),('B?B',['ria',SP,'das'],'sibling full'),('B?B',['mira',SP,'and',SP,'ria'],'both siblings'),('S',['mira',SP,'das'],'own full'),('B',['mira',SP,'sen'],'other family'),('B',['sen'],'other family last'),('B',['ria',SP,'shah'],"sibling's namesake"),('B',['shah'],"sibling's namesake, last")],links=[0,1])
        world('e'+la,la,[('mira','das'),('tara','das')],0,[('S',['mira',SP,'das'],'own'),('S',['das'],'last name of both twins'),('B',['tara'],'twin'),('B',['tara',SP,'das'],'twin full'),('B',['mira',SP,'and',SP,'tara'],'both twins')])
        world('f'+la,la,[('mira','das'),('mira','das')],0,[('S',['mira'],'same full name'),('S',['mira',SP,'das'],'same full name'),('S',['mira','la'],'same + ending')])
        world('g'+la,la,[('mira','das'),('mira','sen')],0,std()[:9],unspelt=(1,))
        world('h'+la,la,[('mira','das'),('mira','sen')],0,std()[:9],unspelt=(0,))
        world('i'+la,la,[('mira','das'),('mira','sen')],0,[('S',['@mira',SP,'@das'],'English'),('B',['@mira',SP,'@sen'],'English other'),('B',['@sen'],'English other last'),('B',['mira',SP,'@sen'],'mixed')])
    say('tries',N,'not as expected',bad); save('two-more.txt')
