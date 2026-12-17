import fs from 'node:fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const OUT='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q79-redteam-2-access-money-privacy';
export const SESS=OUT+'/../../../../secrets-q79.json'; // outside repo? placed in scratchpad parent
const STORE='/tmp/claude-0/s/934626150196/scratchpad/q79-sessions.json';
export function load(){try{return JSON.parse(fs.readFileSync(STORE,'utf8'))}catch{return {}}}
export function save(s){fs.writeFileSync(STORE,JSON.stringify(s),{mode:0o600})}
export async function http(path,{method='POST',body,token,headers={}}={}){
  const r=await fetch(URL_+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)}).catch(e=>({status:599,text:async()=>'client timeout 30s'}));
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}
  return {status:r.status,body:j};
}
export async function signin(name){
  const email=`qa-q79-${name}@example.test`;
  let r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
  if(r.status!==200){
    const s=await http('/auth/v1/signup',{body:{email,password:PW}});
    r=await http('/auth/v1/token?grant_type=password',{body:{email,password:PW}});
    if(r.status!==200) throw new Error('signin fail '+name+' '+r.status+' '+JSON.stringify(r.body).slice(0,200));
  }
  const s=load();s[name]={token:r.body.access_token,uid:r.body.user.id,email};save(s);
  return s[name];
}
export const rpc=(fn,args,token)=>http('/rest/v1/rpc/'+fn,{body:args??{},token});
export const get=(p,token)=>http('/rest/v1/'+p,{method:'GET',token});
export function row(r){
  const f=OUT+'/RESULTS.csv';
  const cols=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
  if(!fs.existsSync(f))fs.writeFileSync(f,cols.join(',')+'\n');
  r.build_sha='2182887143';
  fs.appendFileSync(f,cols.map(c=>'"'+String(r[c]??'').replace(/"/g,'""').replace(/\n/g,' ')+'"').join(',')+'\n');
}
export const short=(x,n=220)=>(typeof x==='string'?x:JSON.stringify(x)).replace(/eyJ[\w.-]+/g,'[jwt]').replace(/[a-f0-9]{64}/g,'[code]').slice(0,n);
export const denied=r=>r.status>=400||(Array.isArray(r.body)&&r.body.length===0);
export async function T(id,ref,persona,surface,expected,steps,fn,{phase='attack',sev=''}={}){
  let out;
  try{out=await fn()}catch(e){out={status:'BLOCKED',actual:'script error '+e.message,reason:'script error'}}
  const row_={row_id:id,plan_ref:ref,persona,phase,surface,expected_before_run:expected,steps,actual:out.actual,status:out.status,reason_if_not_pass:out.reason||'',evidence:out.evidence||('scripts/'+process.argv[1].split('/').pop()+' output line '+id),severity_guess:out.status==='FAIL'?(out.sev||sev):''};
  row(row_);console.log(id,out.status,short(out.actual,160));
}
export const P=(ok,actual,reason,sev)=>ok?{status:'PASS',actual}:{status:'FAIL',actual,reason,sev};
