"""P330, neighbour of 13709: do other doors answer a guess, quietly and without end? An invited coach saves a note for the group; a refusal tells that a word is a child of the academy."""
from db import *
o=person('Meera'); a=academy(o); mine=batch(a,'Weekend'); other=batch(a,'Evening'); m=kid(a,'Gauri Sen',mine)
IN='Aarav Zoya Kabir Tanvi Farhan'.split(); OUT='Reyansh Lakshmi Imran Pooja Omkar Kavya Rudra Navya Harsh Sneha'.split()
for n in IN: kid(a,n+' Shaikh',other)
c=coach_in(o,a,mine); s=nid(); must(run(f"insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values('{s}','{a}','{mine}',now()-interval '2 hours',now()-interval '1 hour')"))
print('v6_words_to_ask sees them:',run(f"select public.v6_words_to_ask('{mine}',null,'Zoya')",c))
note=lambda t,state='draft': run(f"select public.save_observation('{a}','{nid()}',0,'{mine}','{s}','batch',array['{m}']::uuid[],'{t}','{state}')",c)
for st in ('draft','recorded'): print(st,'harmless',note('We paint a river',st),'| a name of the other class',note('Zoya paints a river',st))
right=0; t0=time.time(); r={n:note(f'{n} paints a river','recorded')[0] for n in IN*20+OUT*20}; print('300 tries in',round(time.time()-t0,1),'s; refused:',[n for n in r if not r[n]],'accepted:',[n for n in r if r[n]])
