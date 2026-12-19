import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page,p=S.parent.page; const tp=S.tok.parent;
 const ria='b68f8022-e1f1-485c-91e8-9f4759d96253', kiara='6cb01ef3-f05b-4bb9-a99c-77b6685df725', ses='e2cb2b6e-ab84-4552-a410-d6634eb72edd', can='0b43f268-121e-49b4-b127-de1787aa8b0b';
 log('parent request excused Ria: '+await A.call(p,tp,'request_makeup',{target_session:ses,target_student:ria}));
 log('parent request again (dup): '+await A.call(p,tp,'request_makeup',{target_session:ses,target_student:ria}));
 log('parent request for Kiara (absent? not own child): '+await A.call(p,tp,'request_makeup',{target_session:ses,target_student:kiara}));
 await H.openBatch(page,'Sunrise Under-10'); const t=await L.text(page,9000); const i=t.indexOf('Make-up requests'); log(t.slice(i,i+500).split('\n').join(' | '));
}
