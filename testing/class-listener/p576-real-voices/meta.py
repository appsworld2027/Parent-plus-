import sys,fsspec,pyarrow.parquet as pq,collections
d,pat,cols=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
import json,urllib.request
fs=[x['path'] for x in json.loads(urllib.request.urlopen(f'https://huggingface.co/api/datasets/{d}/tree/main?recursive=true').read()) if pat in x['path'] and x['path'].endswith('parquet')]
first=True
for p in fs[:int(sys.argv[4])]:
    f=pq.ParquetFile(fsspec.open(f'https://huggingface.co/datasets/{d}/resolve/main/{p}',block_size=1<<18).open())
    if first: print(f.schema_arrow.remove_metadata() ); first=False
    print(p,f.metadata.num_rows,f.metadata.num_row_groups)
    t=f.read(columns=cols).to_pylist()
    for r in t[:int(sys.argv[5])]: print({k:str(v)[:400] for k,v in r.items()})
