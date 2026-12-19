export default async function({S,L,log,q}){ const page=S.coach.page; const s=await L.shots(page,q.get('ids').split(','),q.get('step')); log(s.join(';')); }
