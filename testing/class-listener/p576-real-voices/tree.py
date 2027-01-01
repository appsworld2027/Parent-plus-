import json,sys,urllib.request
for d in sys.argv[1:]:
    k,d=d.split(':'); r=json.loads(urllib.request.urlopen(f'https://huggingface.co/api/{k}/{d}/tree/main?recursive=true').read())
    print(d,[(x['path'],x['size']//1000) for x in r if x['type']=='file'][:60])
