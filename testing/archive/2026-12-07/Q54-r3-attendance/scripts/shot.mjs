export default async function({getPage,L,log,q}){ const p=await getPage(q.get('role')||'coach'); await L.shot(p,'dbg','now'); log((await L.text(p,600)).replace(/\n+/g,' | ')); }
