import fs from 'fs';
export const URL='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const accts={ownerA:'qa-q78-ownera@example.test',ownerB:'qa-q78-ownerb@example.test',parentA:'qa-q78-parenta@example.test',parentB:'qa-q78-parentb@example.test',staffC:'qa-q78-staffcoach@example.test'};
export async function raw(path,{method='GET',token,body,headers={}}={}){
  const r=await fetch(URL+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:body?JSON.stringify(body):undefined});
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}
  return {status:r.status,body:j};
}
export async function signup(email){return raw('/auth/v1/signup',{method:'POST',body:{email,password:PW}});}
export async function signin(email){
  const r=await raw('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password:PW}});
  if(r.status!==200) return {error:r};
  return {token:r.body.access_token,uid:r.body.user.id};
}
export const rpc=(n,a,token)=>raw('/rest/v1/rpc/'+n,{method:'POST',token,body:a||{}});
export const get=(p,token)=>raw('/rest/v1/'+p,{token});
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const sess={};
export async function login(k){ if(!sess[k]) {let s=await signin(accts[k]); if(s.error){await signup(accts[k]); s=await signin(accts[k]);} if(s.error) throw new Error('login fail '+k+' '+JSON.stringify(s.error.body).slice(0,200)); sess[k]=s;} return sess[k];}
