import {signin,req,rpc,row} from './lib.mjs'; import fs from 'fs';
const s=await signin('qa-q81-parentb@example.test'); const tok=s.body.access_token;
const before=await rpc('coach_persona_save',{patch:{displayName:'Zed Two'}},tok);
const lo=await req('/auth/v1/logout?scope=global',{method:'POST',token:tok});
const after=await rpc('coach_persona_save',{patch:{displayName:'Zed Three'}},tok);
const rd=await req('/rest/v1/coach_persona?select=display_name',{token:tok});
const l=`rerun (parentB account, persona write): before logout ${before.status}; logout ${lo.status}; write after logout ${after.status}; read after logout ${rd.status} ${JSON.stringify(rd.body).slice(0,80)}`;
fs.appendFileSync('evidence/90_jwt.log',l+'\n'); console.log(l);
row({row_id:'Q81-ADV50-5',plan_ref:'ADV-50',persona:'parentB (second account)',phase:'rerun to rule out flake',surface:'REST coach_persona_save',expected_before_run:'Write with the access token of a globally signed-out session is refused.',steps:'sign in, write (ok), global sign-out, write again with same access token',actual:l,status:after.status>=400?'PASS':'FAIL',reason_if_not_pass:after.status>=400?'':'Reproduced on a second account: revoked-session access token still writes (stateless JWT until expiry).',evidence:'evidence/90_jwt.log',severity_guess:after.status>=400?'':'S3'});
