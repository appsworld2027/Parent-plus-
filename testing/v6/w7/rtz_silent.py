"""Lane RTZ: common names typed in English, named in Hindi or Marathi, at every door of the real local server without an answer. Expected before the run: every line refused P0409 until the coach answers."""
from rtu_kit import *
class W(V):
    def __init__(s,email,new=False): super().__init__(email.replace("rtj-","rtz-").replace("rtf-","rtz-").replace("rtu-","rtz-"),new)
K.F.U=W
A=coach('zsi','Rina Shah'); b=batch(A,'Beginners'); om=kid(A,'Om Patil',[b]); s=cls(A,b,'1 day'); P=parent(A,[(om,'Om')],'zsp')
for n in ('Namrata Joshi','Ramya Iyer','Saumya Sen','Samrat Rao','Ayesha Khan','Hriday Shah'): kid(A,n,[b])
l=link(A,om)
for who,t in [('Namrata','नम्रता आज रो रही थी'),('Ramya','रम्या बीमार है'),('Saumya','सौम्या की फीस बाकी है'),('Samrat','सम्राट ने मारपीट की'),('Ayesha','आयशा बीमार है'),('Hriday','हृदय आज गिर गया'),('control: Diya is not on the list, Priya neither','कल मिलते हैं')]:
    free(A); q,r=note(A,b,[om],t); say(who,'|',t,'| words to ask',A.rpc('v6_words_to_ask',target_batch=b,target_student=None,said=t)[1],'| class',res(say_class(A,b,t)),'| note to Om saved',res(r),'sent',res(queue(A,q,[om])) if r[0]<300 else '-','| conversation',res(A.rpc('send_family_message',target_link=l,body_in=t)))
say('family of Om reads',reads(P)); say('feedback',[(y.get('snapshot') or {}).get('note') for y in P.rpc('get_parent_feedback_handoffs')[1]] if isinstance(P.rpc('get_parent_feedback_handoffs')[1],list) else '-')
