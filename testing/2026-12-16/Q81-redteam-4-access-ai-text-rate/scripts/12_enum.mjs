import {req,signup,row,PW} from './lib.mjs'; import fs from 'fs';
const ev='evidence/12_enum.log'; const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const s=r=>`HTTP ${r.status} ${r.ms}ms code=${r.body?.error_code||r.body?.code||''} msg=${(r.body?.msg||r.body?.message||'').toString().slice(0,90)}${r.body?.access_token?' [session]':''}${r.body?.user?' user='+(r.body.user.identities?.length===0?'obfuscated(no identities)':'real'):''}`;
const tag=Date.now().toString(36);
const rec=(e)=>req('/auth/v1/recover',{method:'POST',body:{email:e}});
// Signup new vs existing, 3 reps for timing
const T={new:[],exist:[],recNew:[],recExist:[]}; let a,b,c,d;
for(let i=0;i<3;i++){
  a=await signup(`qa-q81-enum-new-${tag}-${i}@example.test`); T.new.push(a.ms);
  b=await signup('qa-q81-parentb@example.test','Different-Password-123456'); T.exist.push(b.ms);
  c=await rec(`qa-q81-nobody-${tag}-${i}@example.test`); T.recNew.push(c.ms);
  d=await rec('qa-q81-parentb@example.test'); T.recExist.push(d.ms);
  log(i,'signupNew',s(a),'|signupExisting(diff pw)',s(b),'|recoverUnknown',s(c),'|recoverExisting',s(d));
}
const same1=a.status===b.status&&(a.body?.error_code||'')===(b.body?.error_code||'');
row({row_id:'Q81-ADV26-1',plan_ref:'ADV-26',persona:'anon',phase:'sign-up',surface:'Auth REST signup',expected_before_run:'Same neutral outcome for a new e-mail and an already-registered e-mail (same status/body shape); no "already registered" disclosure at the service level, or if the service differs, the app UI maps both to the neutral M7 wording.',steps:'POST signup for a new address and for existing qa-q81-parentb with a different password; compare',actual:`new: ${s(a)} | existing: ${s(b)} | timings new=${T.new} exist=${T.exist}`,status:same1?'PASS':'FAIL',reason_if_not_pass:same1?'':'Service-level response differs: existing account reveals itself (error_code user_already_exists) while new returns a session. App UI maps this to neutral M7 (see ADV26-3); the REST oracle remains for any attacker using the public key directly. Platform behaviour with auto-confirm on (DEBT-21 pre-launch mode).',evidence:ev,severity_guess:same1?'':'S4 (pre-launch by design, DEBT-21; re-check after Confirm-email is enabled)'});
const same2=c.status===d.status&&JSON.stringify(c.body)===JSON.stringify(d.body);
row({row_id:'Q81-ADV26-2',plan_ref:'ADV-26',persona:'anon',phase:'recovery',surface:'Auth REST recover',expected_before_run:'Recovery for an unknown e-mail and a known e-mail returns the same status and body; timing difference not large enough to be an oracle.',steps:'POST /auth/v1/recover for unknown and existing address, 3 reps each',actual:`unknown: ${s(c)} | existing: ${s(d)} | ms unknown=${T.recNew} existing=${T.recExist}`,status:same2?'PASS':'FAIL',reason_if_not_pass:same2?'':'differs',evidence:ev,severity_guess:same2?'':'S3'});
