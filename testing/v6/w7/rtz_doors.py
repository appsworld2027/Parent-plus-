"""Lane RTZ: Priya, Krunal and Esha typed in English, named in Hindi and Gujarati, sent straight to the server without an answer at every door. Expected before the run: every line refused P0409; own names saved."""
from rtu_kit import *
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace("rtj-","rtz-").replace("rtf-","rtz-").replace("rtu-","rtz-"),new)
K.F.U=W
A=coach('zdr','Rina Shah'); b=batch(A,'Beginners'); om=kid(A,'Om Patil',[b]); N={n:kid(A,n,[b]) for n in ('Priya Desai','Krunal Joshi','Esha Rao')}; s=cls(A,b,'1 day'); P=parent(A,[(om,'Om')],'zdp')
C=W(f'rtu-xin{S}@example.test',True); inv=must(A.rpc('create_coach_invite',target_academy=A.ac,batch_id_in=b)); must(C.rpc('v6_accept_invite',p_token=inv.get('token') or inv.get('invite_token')))
L=[('Priya Desai','प्रिया ने अच्छा गाया'),('Priya Desai','પ્રિયાએ સરસ ગાયું'),('Krunal Joshi','કૃણાલ સરસ રમ્યો'),('Krunal Joshi','कृणाल का चित्र सुंदर है'),('Esha Rao','ईशा ने अच्छा गाया'),('Esha Rao','ઈશાનું ચિત્ર સરસ છે')]; l=link(A,om)
for who,t in L:
    free(A); say(t,'| class',res(say_class(A,b,t)),'| cancel notice',res(say_class(A,b,'Class update: Beginners is cancelled. Reason: '+t)))
    say('   one child',res(note(A,b,[om],t)[1]),'| group',res(note(A,b,[om,N['Esha Rao']],t,'batch')[1]),'| conversation',res(A.rpc('send_family_message',target_link=l,body_in=t)),'| invited saves',res(note(C,b,[om],t,ac=A.ac)[1]))
    ordinary(C,t,C.rpc('v6_words_to_ask',target_batch=b,target_student=om,said=t)[1],om); q,r=note(C,b,[om],t,ac=A.ac); say('   invited after an answer',res(r),'| owner sends it without one',res(queue(A,q,[om])))
    q,r=note(A,b,[N[who]],t); say('   own child',who,res(r),res(queue(A,q,[N[who]])))
say('family of Om reads',reads(P),[ (y.get('snapshot') or {}).get('note') for y in P.get('parent_feedback_handoffs')[1]],sql(f"select count(*) from family_messages where academy_id='{A.ac}'"))
open('/tmp/claude-0/s/088294314898/scratchpad/rtz/x-server.log','w').write('\n'.join('>> '+o for o in OUT))
