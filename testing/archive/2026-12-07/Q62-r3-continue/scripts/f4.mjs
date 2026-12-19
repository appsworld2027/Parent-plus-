export default async function({S,L,log}){ const page=S.coach.page; const t=(await L.text(page,12000)).split('\n'); log(t.slice(8,60).join(' | ')); }
