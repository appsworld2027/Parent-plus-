"""Lane RTW: a note with a look-alike word, saved by the invited coach who answered for it; the owner then meets it on the earlier screens (V6 off). Local only."""
from rtx_seed import *
def saved(tag,who,t,words):
    v=json.load(open(D+tag+'.json')); c=W(v['coach']); k=v['kids'][who]; q=nid()
    print(c.rpc('v6_ordinary_words',recipient=k,said=t,words=words)); r=c.rpc('save_observation',target_academy=v['ac'],target_observation=q,expected_revision=0,target_batch=v['b'],target_session=None,audience_kind='student',recipient_ids=[k],note_text=t,desired_status='recorded'); print(r[0],str(r[1])[:200]); return q
if __name__=="__main__":
  for t in sys.argv[1:]: print(saved(t,'Mira Shah','Mira thanked Rohanbhai kindly',['Rohanbhai']))
