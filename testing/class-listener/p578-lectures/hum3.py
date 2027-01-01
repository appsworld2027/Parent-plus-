import fsspec,pyarrow.parquet as pq,json,sys
B='https://huggingface.co/datasets/humyn-labs/Indic-High-Fidelity-MultiSpeaker-ASR/resolve/main/data/train-%05d-of-00022.parquet'
for i in(13,14):
    for g in range(9):
        f=pq.ParquetFile(fsspec.open(B%i).open())
        if g>=f.metadata.num_row_groups: break
        for k,r in enumerate(f.read_row_group(g).to_pylist()):
            if r['language']!='Hindi': continue
            b=r['audio']['bytes'] if isinstance(r['audio'],dict) else r['audio']; t=json.loads(r['transcript_json'])
            print(i,g,k,r['file_name'],len(b),len(t),t[-1]['end'],len(r['transcript_json']))
            open(f"data/humyn/{i}_{r['file_name']}",'wb').write(b); json.dump(t,open(f"data/humyn/{i}_{r['file_name'][:-4]}.json",'w'))
