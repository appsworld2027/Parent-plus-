import re,sys
p=sys.argv[1]; s=open(p,newline='').read()
s=re.sub(r'<<<<<<< HEAD\r?\n(.*?)=======\r?\n(.*?)>>>>>>> [^\n]+\n',r'\2',s,flags=re.S); assert '<<<<' not in s; open(p,'w',newline='').write(s)
