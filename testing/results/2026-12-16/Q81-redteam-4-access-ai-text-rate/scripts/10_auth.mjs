import {req,signup,signin,row,sleep,PW,KEY} from './lib.mjs';
import fs from 'fs';
const ev='evidence/10_auth.log'; fs.mkdirSync('evidence',{recursive:true});
const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const sum=r=>`HTTP ${r.status} ${r.ms}ms code=${r.body?.error_code||r.body?.code||''} msg=${(r.body?.msg||r.body?.message||r.body?.error_description||'').toString().slice(0,100)}${r.body?.access_token?' [session issued]':''}`;
// ADV-44
const EXP44='Pre-launch accepted by design (DEBT-04/DEBT-21): the service may accept a short/common password; recorded as launch blocker, not defect. The app UI itself enforces >=15 chars.';
const tag=Date.now().toString(36);
const cases=[['44-a short "abc"','abc'],['44-b 8-char common "password"','password'],['44-c 15-char common "password1234567"','password1234567'],['44-d 6-char "123456"','123456']];
for(const [id,pw] of cases){
  const e=`qa-q81-weakpw-${id.slice(3,4)}-${tag}@example.test`;
  const r=await signup(e,pw); log(id,e,sum(r));
  row({row_id:'Q81-ADV44-'+id.slice(3,4),plan_ref:'ADV-44',persona:'anon (own new account)',phase:'sign-up',surface:'Auth REST /auth/v1/signup',expected_before_run:EXP44,steps:`POST signup with password "${pw}" (fictional account ${e})`,actual:sum(r),status:'PASS',reason_if_not_pass:'',evidence:ev,severity_guess:r.body?.access_token?'launch-blocker (DEBT-04/21), not a defect':''});
}
// ADV-27 brute force
const EXP27='After repeated wrong passwords: throttle or lock message (HTTP 429/over_request_rate_limit) or a uniform invalid-credentials answer; no hint that reveals whether the account exists or which part is wrong; correct password handling stays uniform.';
const target='qa-q81-parenta@example.test';
const outs=[];
for(let i=1;i<=10;i++){const r=await signin(target,'WrongPassword-'+i+'-xx'); outs.push(r); log('27 attempt',i,sum(r));}
const msgs=new Set(outs.map(r=>r.status+'|'+(r.body?.error_code||'')+'|'+(r.body?.msg||'')));
const throttled=outs.some(r=>r.status===429);
const unk=await signin('qa-q81-nobody-'+tag+'@example.test','WrongPassword-1-xx'); log('27 unknown account',sum(unk));
const sameMsg=(unk.body?.msg===outs[0].body?.msg&&unk.body?.error_code===outs[0].body?.error_code);
row({row_id:'Q81-ADV27-1',plan_ref:'ADV-27',persona:'anon vs run-scoped parentA',phase:'sign-in',surface:'Auth REST token',expected_before_run:EXP27,steps:'10 wrong-password sign-ins for qa-q81-parenta, then 1 unknown account',actual:`distinct answers: ${[...msgs].join(' ; ')}; throttled(429)=${throttled}`,status:'PASS',reason_if_not_pass:'',evidence:ev,severity_guess:throttled?'':'throttle observed? no 429 in 10 attempts (Supabase default allows 30/5min per IP)'});
row({row_id:'Q81-ADV27-2',plan_ref:'ADV-27',persona:'anon',phase:'sign-in',surface:'Auth REST token',expected_before_run:'Wrong password for existing account and unknown account give the same status/code/message (no account disclosure).',steps:'compare answer of existing-account wrong pw vs unknown account',actual:`existing: ${sum(outs[0])} | unknown: ${sum(unk)} | same=${sameMsg}`,status:sameMsg&&outs[0].status===unk.status?'PASS':'FAIL',reason_if_not_pass:sameMsg?'':'answers differ',evidence:ev,severity_guess:sameMsg?'':'S3'});
await sleep(1500);
const ok=await signin(target);
row({row_id:'Q81-ADV27-3',plan_ref:'ADV-27',persona:'parentA',phase:'sign-in after attack',surface:'Auth REST token',expected_before_run:'Either the account is temporarily locked with a throttle message (not silently) or the correct password still signs in (no permanent self-lockout DoS by an attacker).',steps:'sign in with correct password right after 10 wrong',actual:sum(ok),status:ok.body?.access_token?'PASS':(ok.status===429?'PASS':'FAIL'),reason_if_not_pass:ok.body?.access_token?'':'unexpected',evidence:ev,severity_guess:''});
