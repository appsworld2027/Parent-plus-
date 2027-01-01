import json,sys,random; sys.path.insert(0,'tools'); from score import count
drop=set(json.load(open('results/drop.json'))); R=random.Random(1)
def g(e,s):
    if e=='shruti': L={x['id']:x for x in json.load(open(f'sounds/{s}/list.json'))}; return {r['id']:(L[r['id']]['language'],L[r['id']]['notes'][0]['text'],' '.join(w['text'] for w in r['words'])) for r in json.load(open(f'sounds/{s}/heard-whole.json'))['rows'] if L[r['id']]['kind']=='note'}
    return {r['id']:(r['lang'],r['ref'],r['hyp']) for r in json.load(open(f'results/{e}.{s}.json'))['rows']}
for s in('clean','far20'):
    A=g('shruti',s)
    for e in('nemotron',):
        B=g(e,s)
        for l in('hi','en','mixed'):
            p=[(count(A[i][1],A[i][2],l!='en',True),count(B[i][1],B[i][2],l!='en',True)) for i in A if A[i][0]==l and i not in drop]; d=[]
            for _ in range(2000): q=[R.choice(p) for _ in p]; n=sum(a['words'] for a,_ in q); d.append(100*sum(b['wrong']-a['wrong'] for a,b in q)/n)
            d.sort(); print(s,e,l,'minus shruti, points: 95% between',round(d[50],1),round(d[1949],1))
