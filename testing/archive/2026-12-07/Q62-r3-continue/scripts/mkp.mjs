export default async function({S,L,log,q,mk}){ const r=q.get('role'); const o=await mk(r); S[r].page=o.page; log('ctx '+r); }
