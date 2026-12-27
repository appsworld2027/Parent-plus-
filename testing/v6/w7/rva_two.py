"""Lane RVA: two children with the same first name, both with a spelling. EXPECTED (05-DECISIONS section 19: "the child's own in a note for that child"): a note that names only its own child is sent."""
import sys
if "copy" in sys.argv: import rva_db
from rva_kit import *
O=coach('two','Kavita Rao'); b=batch(O,'Beginners'); A=kid(O,'Mira Das',[b]); B=kid(O,'Mira Sen',[b]); J=kid(O,'John',[b]); H=kid(O,'Johnny Rao',[b]); P=parent(O,[(A,'Mira')],'twop'); l=link(O,A)
def go(t,k,who): q,r=note(O,b,[k],t); say('note for',who,'|',t,'|',res(r) if r[0]>=300 else res(queue(O,q,[k])))
card=lambda t: O.rpc('approve_child_card',target_academy=O.ac,target_student=A,card_month='2026-12',card_signature='s',card_idea='',card_body=t)
L=['मीरा ने आज बहुत अच्छा गाया','मीरा दास ने आज अच्छा गाया','मीराला शाबास','Mira sang well today']
for step in ('no spelling yet','both spelled'):
    say('==',step)
    for t in L: go(t,A,'Mira Das'); say('   private message',res(O.rpc('send_family_message',target_link=l,body_in=t)),'| month card',res(card(t)),'| asks',O.rpc('v6_words_to_ask',target_batch=b,target_student=A,said=t)[1])
    if step=='no spelling yet':
        say('save',[res(spell(O,k,n,'devanagari',w)) for k,n,w in ((A,'Mira Das','मीरा दास'),(B,'Mira Sen','मीरा सेन'),(J,'John','जॉन'),(H,'Johnny Rao','जॉनी राव'))])
t=L[0]; ordinary(O,t,['मीरा'],A); go(t,A,'Mira Das (after the answer "not another child")')
say('== first names only'); say(res(O.rpc('v6_rename_student',target_student=A,was='Mira Das',new_name='Mira D'))); say(res(spell(O,A,'Mira D','devanagari','मीरा'))); go(t,A,'Mira D, spelled मीरा'); say(res(O.rpc('v6_rename_student',target_student=B,was='Mira Sen',new_name='Mira S'))); say(res(spell(O,B,'Mira S','devanagari','मीरा'))); go(t,A,'Mira D beside Mira S, both मीरा')
say('other child skipped'); say(res(spell(O,B,'Mira S','devanagari',None))); go(t,A,'Mira D, Mira S skipped')
say('== a longer and a shorter one'); [go(x,k,n) for k,n,x in ((J,'John','जॉन ने गाया'),(J,'John','जॉनी ने गाया'),(H,'Johnny Rao','जॉनी ने गाया'),(H,'Johnny Rao','जॉन ने गाया'),(H,'Johnny Rao','जॉनीला शाबास'))]
save("two-copy.txt" if "copy" in sys.argv else "two-real.txt")
