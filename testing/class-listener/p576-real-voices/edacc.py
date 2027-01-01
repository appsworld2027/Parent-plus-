import fsspec,pyarrow.parquet as pq,collections,json,random,os,re
os.makedirs('data/edacc',exist_ok=True); out=[]
import sys
for i,path in enumerate(['test-00000-of-00003','test-00001-of-00003','test-00002-of-00003','train-00000-of-00003','train-00001-of-00003','train-00002-of-00003','validation-00000-of-00001']):
    f=pq.ParquetFile(fsspec.open(f'https://huggingface.co/datasets/changelinglab/edacc-l1cls/resolve/main/data/{path}.parquet',block_size=1<<20).open())
    if i==0: print(f.schema_arrow.names)
    for g in range(f.metadata.num_row_groups):
        t=f.read_row_group(g,columns=['speaker','text','accent','l1','duration_sec']).to_pylist()
        for k,r in enumerate(t):
            if 'ndia' in (r['accent'] or '')+ (r.get('l1') or '') or (r['l1'] or '').lower() in('hindi','tamil','telugu','bengali','marathi','gujarati','punjabi','malayalam','kannada','urdu'): out.append({**r,'f':path,'g':g,'k':k})
print(len(out),collections.Counter((r['accent'],r['l1'],r['speaker']) for r in out))
print(len({(r['f'],r['g']) for r in out})); json.dump(out,open('data/edacc/meta.json','w'))
for r in out[:12]: print(r['text'][:150],r['duration_sec'])
