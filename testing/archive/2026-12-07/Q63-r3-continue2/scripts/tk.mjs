import * as A from './api.mjs?v=1';
export default async function({S,L,log}){ const t=await A.tok(S.coach.page,S,'coach'); const p=await A.tok(S.parent.page,S,'parent'); log('tok '+!!t+' '+!!p); }
