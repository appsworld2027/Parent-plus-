import re,sys,hashlib
for f in sys.argv[1:]:
    s=open(f).read()
    for m in re.finditer(r"create or replace function ([\w.]+)\(.*?\bas \$\$(.*?)\$\$;?",s,re.S):
        b=m[2]; print(m[1],hashlib.md5(b.encode()).hexdigest(),len(b))
