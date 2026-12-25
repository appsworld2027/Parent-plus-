import re,sys
for p in sys.argv[1:]:
    s=open(p).read()
    dec=p.endswith('05-DECISIONS.md')
    def f(m):
        a,b=m[1],m[2]
        if dec and a.lstrip().startswith('## ') and b.lstrip().startswith('## '): return a.rstrip('\n')+'\n\n'+b
        return a+b
    s=re.sub(r'<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> [^\n]+\n',f,s,flags=re.S)
    if dec:
        n=[0]
        def h(m): n[0]+=1; return f'## {n[0]}. '
        heads=re.findall(r'^## (\d+)\. ',s,flags=re.M); print(heads)
        # renumber only repeated ones upwards
        seen=0; out=[]
        for l in s.split('\n'):
            m=re.match(r'## (\d+)\. (.*)',l)
            if m:
                k=int(m[1]); k=k if k>seen else seen+1; seen=k; l=f'## {k}. {m[2]}'
            out.append(l)
        s='\n'.join(out)
    open(p,'w').write(s)
