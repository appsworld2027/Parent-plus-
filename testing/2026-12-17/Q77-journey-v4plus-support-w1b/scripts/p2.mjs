import {PW} from './q.mjs';
import fs from 'node:fs';
const URL_='https://zcgcnycnanqkbdlwojln.supabase.co',KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
async function h(path,body){try{const r=await fetch(URL_+path,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(30000)});const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return{status:r.status,body:j}}catch(e){return{status:599,body:'timeout'}}}
const state={};
for(const n of ['owner','coach','solo','other','admin']){const email=`qa-q77-${n}@example.test`;
 for(let i=0;i<20;i++){let r=await h('/auth/v1/token?grant_type=password',{email,password:PW});
  if(r.status===400){const s=await h('/auth/v1/signup',{email,password:PW});console.log(n,'signup',s.status);r=await h('/auth/v1/token?grant_type=password',{email,password:PW});}
  if(r.status===200){state[n]=r.body.user.id;console.log(n,'OK',r.body.user.id.slice(0,8));break;}
  console.log(n,'try',i,r.status);await new Promise(z=>setTimeout(z,5000));}}
fs.writeFileSync('/tmp/claude-0/s/934626150196/scratchpad/q77-state.json',JSON.stringify(state));console.log('done');
