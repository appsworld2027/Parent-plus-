import fs from 'node:fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const STORE='/tmp/claude-0/s/934626150196/scratchpad/q83-sessions.json';
export const load=()=>{try{return JSON.parse(fs.readFileSync(STORE,'utf8'))}catch{return {}}};
export const save=s=>fs.writeFileSync(STORE,JSON.stringify(s),{mode:0o600});
export async function http(path,{method='POST',body,token,headers={},raw,timeout=30000}={}){
  const t0=Date.now();
  const r=await fetch(URL_+path,{method,headers:{apikey:KEY,...(raw?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:(raw?body:JSON.stringify(body)),signal:AbortSignal.timeout(timeout)}).catch(e=>({status:599,text:async()=>'client timeout/err '+e.message,headers:new Headers()}));
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}
  return {status:r.status,body:j,ms:Date.now()-t0,headers:r.headers};
}
export async function signin(name){
  const email=`qa-q83-${name.toLowerCase()}@example.test`;
  let r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
  if(r.status!==200){await http('/auth/v1/signup',{body:{email,password:PW}});
    r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
    if(r.status!==200)throw new Error('signin '+name+' '+r.status);}
  const s=load();s[name]={...(s[name]||{}),token:r.body.access_token,refresh:r.body.refresh_token,uid:r.body.user.id,email};save(s);return s[name];
}
export const rpc=(fn,args,token)=>http('/rest/v1/rpc/'+fn,{body:args??{},token});
export const get=(p,token)=>http('/rest/v1/'+p,{method:'GET',token});
export const short=(x,n=200)=>(typeof x==='string'?x:JSON.stringify(x)).replace(/eyJ[\w.-]+/g,'[jwt]').slice(0,n);
export function out(id,status,actual){console.log(id,status,short(actual,260));
  fs.appendFileSync('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q83-verify/evidence/run.log',`${new Date().toISOString()} ${id} ${status} ${short(actual,400)}\n`);}
