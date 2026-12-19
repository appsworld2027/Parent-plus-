import fs from 'fs';
export const URL_='https://zcgcnycnanqkbdlwojln.supabase.co';
export const KEY='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
export const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
export const OUT='/tmp/claude-0/s/934626150196/scratchpad/qa-wt/testing/2026-12-16/Q81-redteam-4-access-ai-text-rate';
export const SHA='2182887143fd5542d46e2b007b7467a763a48b17';
export const APP='https://parent-plus-varcel-2vilf55gz-appsworld2027.vercel.app';
export async function req(path,{method='GET',body,token,headers={}}={}){
  const t0=Date.now();
  const r=await fetch(URL_+path,{method,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
  const txt=await r.text(); let j; try{j=JSON.parse(txt)}catch{j=txt}
  return {status:r.status,body:j,ms:Date.now()-t0,headers:Object.fromEntries(r.headers)};
}
export const signup=(email,password=PW)=>req('/auth/v1/signup',{method:'POST',body:{email,password}});
export const signin=(email,password=PW)=>req('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
export const rpc=(fn,args,token)=>req('/rest/v1/rpc/'+fn,{method:'POST',body:args,token});
const hdr=['row_id','plan_ref','persona','phase','surface','expected_before_run','steps','actual','status','reason_if_not_pass','evidence','severity_guess','build_sha'];
const q=v=>'"'+String(v??'').replace(/"/g,'""').replace(/\n/g,' ')+'"';
export function row(o){
  const f=OUT+'/RESULTS.csv';
  if(!fs.existsSync(f)) fs.writeFileSync(f,hdr.join(',')+'\n');
  fs.appendFileSync(f,hdr.map(h=>q(h==='build_sha'?SHA:o[h])).join(',')+'\n');
  console.log(o.row_id,o.status,String(o.actual).slice(0,160));
}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
import {chromium} from 'playwright';
export async function browser(w=430,h=900){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});return {b,c,p:await c.newPage()};}
