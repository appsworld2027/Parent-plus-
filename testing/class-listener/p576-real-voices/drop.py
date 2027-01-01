# recordings whose written text does not belong to the sound: every one of the engines gets at least 40% wrong on the clean sound, and the two best by themselves agree more with each other than with the text
import json,sys,collections; sys.path.insert(0,'tools'); from score import count
H={e:{r['id']:r['hyp'] for r in json.load(open(f'results/{e}.clean.json'))['rows']} for e in('indic','nemotron','wsmall','hinglish')}
H['shruti']={r['id']:' '.join(w['text'] for w in r['words']) for r in json.load(open('sounds/clean/heard-whole.json'))['rows']}
out=[]
for r in json.load(open('sounds/refs.json')):
    hi=r['lang']!='en'; w={e:(lambda c:c['wrong']/max(1,c['words']))(count(r['text'],h[r['id']],hi,True)) for e,h in H.items()}
    a=count(H['nemotron'][r['id']] or '-',H['shruti'][r['id']],hi,True); ag=a['wrong']/max(1,a['words'])
    if min(w.values())>=.4 and ag<min(w['nemotron'],w['shruti']): out.append(r['id']); print(r['id'],{k:round(v,2) for k,v in w.items()},round(ag,2),r['text'][:70],'|',H['nemotron'][r['id']][:70])
json.dump(out,open('results/drop.json','w')); print(len(out))
