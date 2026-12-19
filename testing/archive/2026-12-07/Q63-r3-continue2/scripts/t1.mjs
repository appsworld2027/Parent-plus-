import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const page=S.coach.page; const t=S.tok.coach;
 log(await A.get(page,t,'students?select=id,name&order=name'));
 log(await A.get(page,t,'makeup_offers?select=*')); log(await A.get(page,t,'makeup_requests?select=*')); log(await A.get(page,t,'makeup_slots?select=*'));
 log(await A.get(page,t,'attendance?select=session_id,student_id,status'));
}
