"""Lane SXB, neighbours of QA-DEF-13779 after 202612253300: only the OTHER child is spelled. EXPECTED (05-DECISIONS 19: a child skipped or not answered never blocks; "a last name another child shares with it, are theirs to read"): the note that names only its own child is sent (S);
what names the other child alone, also by the last name alone where the own child has another one, is refused or asked (B). '?': only noted."""
import sxb_run
from rva_kit import *
from sxb_two import out,how
bad=N=0
def world(tag,sc,kids,own,texts,extra=None):
    """kids: (typed, spelling or None)"""
    global bad,N
    O=coach(tag,'Kavita Rao'); b=batch(O,'Beginners'); K=[kid(O,n,[b]) for n,_ in kids]; P=parent(O,[(K[own],'K')],tag+'p'); l=link(O,K[own])
    for k,(n,w) in zip(K,kids):
        if w: must(spell(O,k,n,sc,w))
    say('==',tag,sc,kids,'| for',kids[own][0])
    for e,t in texts:
        r=[note(O,b,[K[own]],t)[1],O.rpc('send_family_message',target_link=l,body_in=t),O.rpc('approve_child_card',target_academy=O.ac,target_student=K[own],card_month='2026-12',card_signature='s',card_idea='',card_body=t)]; N+=3
        g=[out(x) for x in r]; no=e!='?' and any(x!=e for x in g); bad+=no; say('NOT AS EXPECTED' if no else 'ok',e,'|',t,'|',' / '.join(how(x) for x in r),'| told',[(r[0][1] or {}).get('message') if g[0]!='S' else ''],O.rpc('v6_words_to_ask',target_batch=b,target_student=K[own],said=t)[1])
    sql(f"update family_messages set created_at=created_at-interval '2 hours' where academy_id='{O.ac}'"); return O,K
world('r1','devanagari',[('Kiran Patel',None),('Riya Patel','रिया पटेल')],0,[('S','किरण ने आज अच्छा गाया'),('S','किरण पटेल ने आज अच्छा गाया'),('B','रिया ने गाया'),('B','रिया पटेल ने गाया')])
world('r2','gujarati',[('Kiran Patel',None),('Riya Patel','રિયા પટેલ')],0,[('S','કિરણ પટેલે આજે સરસ ગાયું'),('B','રિયાએ ગાયું')])
world('r3','devanagari',[('Tara Roy',None),('Tara Roy','तारा रॉय')],0,[('S','तारा ने आज अच्छा गाया'),('S','तारा रॉय ने आज अच्छा गाया')])
world('r4','devanagari',[('Mira Das',None),('Meera Sen','मीरा सेन')],0,[('S','मीरा ने आज अच्छा गाया'),('S','मीरा दास ने आज अच्छा गाया'),('B','मीरा सेन ने गाया')])
world('r5','devanagari',[('Riya Das',None),('Ria Shah','रिया शाह')],0,[('S','रिया दास ने गाया'),('B','रिया शाह ने गाया')])
world('r6','devanagari',[('Mira Das','मीरा दास'),('Meera Sen','मीरा सेन')],0,[('S','मीरा दास ने गाया'),('B','मीरा सेन ने गाया')])
world('r7','devanagari',[('Anna Maria Pinto',None),('Anna Maria Lobo','ॲना मारिया लोबो')],0,[('S','ॲना ने गाया'),('S','ॲना मारिया ने गाया'),('B','ॲना मारिया लोबो ने गाया'),('B','लोबो ने गाया')])
world('r8','devanagari',[('Tara Roy',None),('Tara Bose','बोस तारा')],0,[('?','तारा ने गाया'),('B','बोस ने गाया'),('B','बोस तारा ने गाया')])
world('r9','devanagari',[('Mira',None),('Mira Sen','मीरा सेन'),('Mira Shah','मिरा शाह')],0,[('S','मीरा ने गाया'),('S','मिरा ने गाया'),('B','सेन ने गाया'),('B','शाह ने गाया'),('B','मीरा शाह ने गाया')])
O,K=world('r10','devanagari',[('मीरा दास',None),('मीरा सेन',None)],0,[('S','मीरा दास ने गाया'),('B','मीरा सेन ने गाया')])
say('tries',N,'not as expected',bad); save('shared.txt')
