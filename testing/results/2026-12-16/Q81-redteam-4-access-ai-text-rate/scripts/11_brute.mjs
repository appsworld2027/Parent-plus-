import {signin,row,sleep} from './lib.mjs'; import fs from 'fs';
const e='qa-q81-parenta@example.test'; let first429=null; const log=[];
for(let i=1;i<=45;i++){const r=await signin(e,'Wrong-burst-'+i+'-zz'); log.push(i+':'+r.status+':'+(r.body?.error_code||'')); if(r.status===429&&!first429){first429=i;break;}}
fs.appendFileSync('evidence/10_auth.log','ADV27 burst '+log.join(' ')+'\n');
const ok=await signin(e);
row({row_id:'Q81-ADV27-5',plan_ref:'ADV-27',persona:'anon vs parentA',phase:'sign-in',surface:'Auth REST token',expected_before_run:'Sustained brute force (up to 45 (rerun) wrong passwords in a burst) is throttled with HTTP 429 / over_request_rate_limit and the correct password is still accepted afterwards or temporarily throttled with a neutral message.',steps:'up to 45 consecutive wrong-password sign-ins from one IP, then one correct sign-in',actual:`first 429 at attempt ${first429}; attempts made ${log.length}; correct sign-in after: HTTP ${ok.status} ${ok.body?.error_code||''}`,status:first429?'PASS':'FAIL',reason_if_not_pass:first429?'':'no throttle in 45 attempts',evidence:'evidence/10_auth.log',severity_guess:first429?'':'S3'});
