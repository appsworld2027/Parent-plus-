import json,glob,sys,os,collections; sys.path.insert(0,'tools'); from score import count
only=set(json.load(open('results/drop.json'))) if os.path.exists('results/drop.json') else set()
refs={r['id']:r for r in json.load(open('sounds/refs.json'))}; res=collections.defaultdict(dict); use={}
def add(name,st,rows):
    for l in('hi','en','mixed'):
        g=[r for r in rows if r['lang']==l and r['id'] not in only]
        if g:
            L=[count(r['ref'],r['hyp'],l!='en',True) for r in g]; S=[count(r['ref'],r['hyp'],l!='en',False) for r in g]; s=lambda k,Q=L:sum(c[k] for c in Q)
            res[name,st][l]=(s('wrong'),s('words'),s('d'),s('i'),s('wrong',S))
for f in sorted(glob.glob('results/*.*.json')):
    d=json.load(open(f)); add(d['engine'],d['set'],d['rows']); use[d['engine'],d['set']]=(round(d['cpu'],3),d['mem'])
    if d['set']=='clean': add(d['engine'],'sub',[r for r in d['rows'] if refs[r['id']]['sub']])
for f in sorted(glob.glob('sounds/*/heard-*.json')):
    st=f.split('/')[1]; h=json.load(open(f)); L={x['id']:x for x in json.load(open(f'sounds/{st}/list.json'))}; how=h['how']
    rows=[dict(id=r['id'],lang=L[r['id']]['language'],ref=' '.join(n['text'] for n in L[r['id']]['notes'] if n['id'] not in only),hyp=' '.join(w['text'] for w in r['words'] if not any(n['id'] in only and n.get('from',0)-.2<(w['from']+w['to'])/2<n.get('to',1e9)+.2 for n in L[r['id']]['notes']))) for r in h['rows'] if L[r['id']]['kind']==('note' if how=='whole' else 'class')]
    e=('' if 'indic' in how else 'shruti ')+how; add(e,st,rows); use[e,st]=(round(h['ms']/1000/h['seconds'],3),h['memoryMb'])
for (n,s),v in sorted(res.items(),key=lambda q:(q[0][1],q[0][0])): print(f"{s:8} {n:14}",*(f"{l} {w}/{t} {100*w/t:.0f}% (lost {d} added {i}; strict {100*x/t:.0f}%) |" for l,(w,t,d,i,x) in v.items()),use.get((n,s),''))
