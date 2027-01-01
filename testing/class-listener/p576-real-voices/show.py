import json,sys; sys.path.insert(0,'tools'); from score import count
# show.py <set> <k> : ref and every engine, every k-th of the subset
st,k=sys.argv[1],int(sys.argv[2]); import glob
refs=[r for r in json.load(open('sounds/refs.json')) if r['sub']][int(sys.argv[3]) if len(sys.argv)>3 else 0::k]; H={}
for f in glob.glob(f'results/*.{st}.json'): d=json.load(open(f)); H[d['engine']]={r['id']:r['hyp'] for r in d['rows']}
H['shruti whole']={r['id']:' '.join(w['text'] for w in r['words']) for r in json.load(open(f'sounds/{st}/heard-whole.json'))['rows']}
for r in refs:
    print(f"\n[{r['id']} {r['src']}] SAID: {r['text'][:230]}")
    for e,h in sorted(H.items()):
        if r['id'] in h: c=count(r['text'],h[r['id']],r['lang']!='en',True); print(f"  {e} {c['wrong']}/{c['words']}: {h[r['id']][:230]}")
