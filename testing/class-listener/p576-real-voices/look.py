import json,sys,urllib.request,ssl
def g(u):
    try: return urllib.request.urlopen(u,timeout=40).read().decode()
    except Exception as e: return 'ERR '+str(e)
for d in sys.argv[1:]:
    print('=====',d)
    s=g(f'https://huggingface.co/datasets/{d}/raw/main/README.md'); i=s.find('\n---',4); b=s[i+4:] if i>0 else s
    print(b[:700].strip())
    t=g(f'https://huggingface.co/api/datasets/{d}/tree/main?recursive=true')
    if t[0]=='[': print([(x['path'],x['size']//1000) for x in json.loads(t) if x['type']=='file'][:8])
