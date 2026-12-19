import fs from 'node:fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const OUT='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-17/Q110-retest-w1a-defects';
export const PREVIEW='https://parent-plus-varcel-o2jl6n2bj-appsworld2027.vercel.app';
export const SHA='cfd8cd030dc38ff88bfa138f47cc0dc0e3fc36a0';
const STORE='/tmp/claude-0/s/934626150196/scratchpad/q110-sessions.json';
export const load=()=>{try{return JSON.parse(fs.readFileSync(STORE,'utf8'))}catch{return {}}};
export const save=s=>fs.writeFileSync(STORE,JSON.stringify(s),{mode:0o600});
export async function http(path,{method='POST',body,token,headers={},timeout=30000}={}){
  const t0=Date.now();
  const r=await fetch(URL_+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(timeout)}).catch(e=>({status:599,text:async()=>'client timeout/err '+e.message,headers:new Headers()}));
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}
  return {status:r.status,body:j,ms:Date.now()-t0,headers:r.headers};
}
export async function signin(name){
  const email=`qa-q110-${name}@example.test`;
  let r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
  if(r.status!==200){await http('/auth/v1/signup',{body:{email,password:PW}});r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
    if(r.status!==200) throw new Error('signin fail '+name+' '+r.status+' '+JSON.stringify(r.body).slice(0,150));}
  const s=load();s[name]={...(s[name]||{}),token:r.body.access_token,refresh:r.body.refresh_token,uid:r.body.user.id,email};save(s);return s[name];
}
export const rpc=(fn,args,token,o)=>http('/rest/v1/rpc/'+fn,{body:args??{},token,...o});
export const get=(p,token)=>http('/rest/v1/'+p,{method:'GET',token});
export const short=(x,n=220)=>(typeof x==='string'?x:JSON.stringify(x)).replace(/eyJ[\w.-]+/g,'[jwt]').replace(/[a-f0-9]{64}/g,'[code]').slice(0,n);
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// results
import {execSync} from 'node:child_process';
const HDR=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
const esc=v=>'"'+String(v??'').replace(/"/g,'""').replace(/\r?\n/g,' ')+'"';
const RF=OUT+'/RESULTS.csv';
if(!fs.existsSync(RF))fs.writeFileSync(RF,HDR.join(',')+'\n');
let EXP={};try{const py=execSync(`python3 -c "import csv,json;print(json.dumps({d['defect_id']:[d['expected_before_run'],d['repro'],d['severity'],d['title']] for d in csv.DictReader(open('/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q85-triage-w1/DEFECTS.csv'))}))"`,{maxBuffer:1e7}).toString();EXP=JSON.parse(py);}catch{}
export function rec(id,verdict,actual,{status,evidence='',persona='QA retest',surface='backend/UI',expected,steps,sev='',reason=''}={}){
  // verdict: STILL FAILS | FIXED ON THIS BUILD | NOT REPRODUCIBLE | BLOCKED
  const st=status||({'STILL FAILS':'FAIL','FIXED ON THIS BUILD':'PASS','NOT REPRODUCIBLE':'PASS','BLOCKED':'BLOCKED'}[verdict]);
  const e=EXP[id]||['','','',''];
  const row={row_id:'Q110-'+id,plan_ref:id,persona,phase:'retest',surface,expected_before_run:expected||e[0],steps:steps||e[1],actual:`[${verdict}] `+actual,status:st,reason_if_not_pass:st==='PASS'?'':(reason||verdict),evidence,severity_guess:sev||e[2],build_sha:SHA};
  fs.appendFileSync(RF,HDR.map(h=>esc(row[h])).join(',')+'\n');
  console.log(`[${verdict}] ${id} :: ${short(actual,260)}`);
}
