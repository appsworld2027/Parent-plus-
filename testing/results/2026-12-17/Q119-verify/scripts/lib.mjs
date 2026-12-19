import fs from 'node:fs';
import crypto from 'node:crypto';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const BASE='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const OUT='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q119-exploratory-ux-w2';
export const SHA='cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0';
const STORE='/tmp/claude-0/s/934626150196/scratchpad/q119-state.json';
export const load=()=>{try{return JSON.parse(fs.readFileSync(STORE,'utf8'))}catch{return {}}};
export const save=s=>fs.writeFileSync(STORE,JSON.stringify(s),{mode:0o600});
export const uuid=()=>crypto.randomUUID();
export async function http(path,{method='POST',body,token,headers={}}={}){
  const r=await fetch(URL_+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(+process.env.TMO||30000)}).catch(e=>({status:599,text:async()=>'client timeout'}));
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}
  return {status:r.status,body:j};
}
export async function signin(name){
  const email=`qa-q119-${name.toLowerCase()}@example.test`;
  let r;
  for(let i=0;i<12;i++){
    r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
    if(r.status===200)break;
    if(r.status===400){await http('/auth/v1/signup',{body:{email,password:PW}});}
    await new Promise(z=>setTimeout(z,8000));
  }
  if(r.status!==200)throw new Error('signin fail '+name+' '+r.status);
  const s=load();s[name]={...(s[name]||{}),token:r.body.access_token,uid:r.body.user.id,email};save(s);return s[name];
}
export const rpc=async(fn,args,token)=>{let r;for(let i=0;i<6;i++){r=await http('/rest/v1/rpc/'+fn,{body:args??{},token});if(![500,502,503,504,599].includes(r.status)||(r.status===500&&!/57014/.test(JSON.stringify(r.body))))return r;await new Promise(z=>setTimeout(z,8000));}return r;};
export const get=(p,token)=>http('/rest/v1/'+p,{method:'GET',token});
export const short=(x,n=220)=>(typeof x==='string'?x:JSON.stringify(x)).replace(/eyJ[\w.-]+/g,'[jwt]').replace(/[a-f0-9]{64}/g,'[code]').slice(0,n);
const HDR=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
const esc=v=>'"'+String(v??'').replace(/"/g,'""').replace(/\r?\n/g,' ')+'"';
export function rec(r){const f=OUT+'/RESULTS.csv';if(!fs.existsSync(f))fs.writeFileSync(f,HDR.join(',')+'\n');
  const row={persona:'Parent',surface:'V4',build_sha:SHA,reason_if_not_pass:'',evidence:'',severity_guess:'',...r};
  row.actual=short(row.actual,700);
  fs.appendFileSync(f,HDR.map(h=>esc(row[h])).join(',')+'\n');console.log(`[${row.status}] ${row.row_id} :: ${short(row.actual,160)}`);}
