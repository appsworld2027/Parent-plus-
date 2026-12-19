import {mkClass} from './h3.mjs';
export default async function({getPage,L,log}){ const page=await getPage('coachb');
  for(const [d,s,e] of [['2026-12-07','19:00','20:00'],['2026-12-07','16:00','17:00'],['2026-12-06','16:00','17:00'],['2026-12-05','16:00','17:00'],['2026-12-04','16:00','17:00'],['2026-12-03','16:00','17:00'],['2026-12-02','16:00','17:00']]) log(d+' '+s+': '+await mkClass(page,d,s,e)); await L.shot(page,'setup','classes'); }
