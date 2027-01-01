import fsspec,pyarrow.parquet as pq,json,collections
B='https://huggingface.co/datasets/dianavdavidson/MUCS-Hinglish/resolve/main/data/test-0000%d-of-00002.parquet'; out=[]
for i in(0,1):
    f=pq.ParquetFile(fsspec.open(B%i,block_size=1<<20).open()); c=[n for n in f.schema_arrow.names if n!='audio']
    if i==0: print(c)
    for g in range(f.metadata.num_row_groups):
        for k,r in enumerate(f.read_row_group(g,columns=c).to_pylist()): out.append({**r,'f':i,'g':g,'k':k})
json.dump(out,open('data/mucs.json','w'),default=str,ensure_ascii=False); print(len(out)); [print({k:str(v)[:120] for k,v in r.items()}) for r in out[:6]]
print(collections.Counter(r['speaker_id'] for r in out).most_common(40))
