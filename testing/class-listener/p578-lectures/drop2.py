import sys; sys.path.insert(0,'REAL_VOICES_FOLDER/tools')
from bench import *
# as drop.py, with the three engines at hand (the two others were not valid or not fetched)
H={'nemotron':{r['id']:r['hyp'] for r in json.load(open(W+'results/nemotron.clean.json'))['rows']},**{e:json.load(open(W+f'results/whole-{e}.json')) for e in('shruti','indic')}}; out=[]
for r in json.load(open(W+'sounds/refs.json')):
    hi=r['lang']!='en'; w={e:(lambda c:c['wrong']/max(1,c['words']))(count(r['text'],h[r['id']],hi,True)) for e,h in H.items() if not(e=='indic' and r['lang']=='en')}
    a=count(H['nemotron'][r['id']] or '-',H['shruti'][r['id']],hi,True)
    if min(w.values())>=.4 and a['wrong']/max(1,a['words'])<min(w['nemotron'],w['shruti']): out.append(r['id'])
json.dump(out,open(W+'results/drop.json','w')); print(len(out),out)
for l in('hi','en','mixed'): L=[count(r['text'],H['shruti'][r['id']],l!='en',True) for r in json.load(open(W+'sounds/refs.json')) if r['lang']==l and r['id'] not in out]; print(l,sum(c['wrong'] for c in L),sum(c['words'] for c in L))
