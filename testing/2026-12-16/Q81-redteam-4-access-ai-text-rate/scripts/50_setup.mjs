import {signin,rpc} from './lib.mjs';
for (const w of ['ownera','ownerb']){
  const s=await signin(`qa-q81-${w}@example.test`); const t=s.body.access_token;
  const r=await rpc('save_provider_profile',{p_name:'QA Q81 '+w,p_phone:'9000081001',p_bio:'Fictional QA coach profile for the Q81 red team lane.',p_sports:['Drawing'],p_experience:3},t);
  console.log(w,r.status,JSON.stringify(r.body).slice(0,200));
}
