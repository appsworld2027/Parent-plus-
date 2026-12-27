"""P336, 13540: my own sentences, written before the pattern was read; children Will, May, Joy, Rose who left. Class message, words asked, note (feedback) and message to a family's child, as the owner, in database qa; the app's answer comes from q13540.check.ts."""
import json, sys; sys.path.insert(0,'testing/v6/p321'); sys.dont_write_bytecode=True
from db import *
PASS=["Will you bring a water bottle tomorrow?","May we start ten minutes later on Friday?","Will you bring crayons? May we start at 5?","Will you come to the show on Sunday?","May I change the class to 6 pm?","Will you send the form back this week?","Will there be a class in the holidays?","May I share the song list with you?","Good evening! Will you join the parents' meeting?","Will you be away next week?","May we use old newspapers for the craft class?","Will your child need a new sketchbook?"]
STOP=["Will was sad today","May did not eat her lunch","Will, please sit down","Will Will come tomorrow?","May is ill, is she not?","Will cried when you left, did you know?","I saw May run","Can Will bring crayons?","Will you tell Will to stop?","Will you ask May why she cried?","Will and May fought today","Is May coming?","Will you believe that Will bit a friend?","May I tell you that May fell?"]
NOW=["It was a joy to teach today","We will paint roses next week","You may bring a friend","We will start on Wed 5 May","Joy sang well","Rose drew a cat"]
CASES=[(t,'pass') for t in PASS]+[(t,'stop') for t in STOP]+[(t,'see') for t in NOW]
if __name__=='__main__':
    json.dump(CASES,open('testing/v6/p336/q13540.json','w'),indent=0)
    for left in (True,False):
        o=person('Asha'); a=academy(o); b=batch(a,'Beginners'); m=kid(a,'Mira Rao',b)
        for n in ('Joy Das','Rose Paul','Will Roy','May Lobo'): kid(a,n,None if left else b,left)
        s=nid(); must(run(f"insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values('{s}','{a}','{b}',now()-interval '2 hours',now()-interval '1 hour')"))
        from concurrent.futures import ThreadPoolExecutor
        def one(c):
            t,w=c; e=t.replace("'","''"); hold=lambda q:'begin; '+q+'; rollback'
            r=[run(hold(f"select public.post_batch_announcement('{b}','{e}')"),o), run(hold(f"select public.save_observation('{a}','{nid()}',0,'{b}','{s}','student',array['{m}']::uuid[],'Mira drew well. {e}','recorded')"),o), run(hold(f"select public.v6_words_to_ask('{b}','{m}','{e}')"),o)]
            return t,w,r
        bad=0
        for t,w,r in ThreadPoolExecutor(6).map(one,CASES):
            doors=['passes' if x[0] else ('REFUSED' if 'name' in x[1].lower() else 'ERROR '+x[1]) for x in r[:2]]
            ok={'pass':doors==['passes']*2,'stop':doors==['REFUSED']*2}.get(w,True); bad+=not ok
            print(('ok   ' if ok else 'LOOK ') if w!='see' else 'now  ', 'left' if left else 'here',w,'|',t,'| class message',doors[0],'| feedback',doors[1],'| asks',r[2][1])
        print('not as expected:',bad)
