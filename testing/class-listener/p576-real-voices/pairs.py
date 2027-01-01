import json,sys,collections; sys.path.insert(0,'tools'); from score import count
d=json.load(open(sys.argv[1])); l=sys.argv[2]; c=collections.Counter()
for r in d['rows']:
    if r['lang']==l: c.update(f"{a or '-'}>{b or '-'}" for a,b in count(r['ref'],r['hyp'],l!='en',True)['pairs'])
print(' | '.join(f'{k}{"*"+str(v) if v>1 else ""}' for k,v in c.most_common(int(sys.argv[3]))))
