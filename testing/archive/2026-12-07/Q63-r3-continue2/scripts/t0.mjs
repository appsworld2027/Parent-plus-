import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const page=S.coach.page; const t=await A.tok(page,S,'coach'); log('coach tok '+!!t);
 log(await A.get(page,t,'class_sessions?select=id,batch_id,starts_at,status,academy_id&order=starts_at.asc'));
 const p=S.parent.page; const tp=await A.tok(p,S,'parent'); log('parent tok '+!!tp);
 log(await A.get(p,tp,'children?select=id,name&limit=5'));
}
