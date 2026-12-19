export default async function({S,L,log,q}){ const page=S[q.get('s')||'coach'].page; log((await L.text(page,+(q.get('n')||2500))).split('\n').join(' | ')); }
