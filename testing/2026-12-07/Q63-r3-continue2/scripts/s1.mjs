export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 for(const [d,s,e] of [['2026-11-23','16:00','17:00'],['2026-11-30','16:00','17:00'],['2026-11-27','16:00','17:00']]) log(d+': '+await H.addClass(page,{date:d,start:s,end:e}));
}
