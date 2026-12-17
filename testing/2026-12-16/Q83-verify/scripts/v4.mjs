import {load,save,rpc,http,get,short,out,signin,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB;
// ADV50: global logout then write with old token
const T=await signin('staffC');
const before=await rpc('coach_persona_save',{patch:{displayName:'Q83 staffC pre'}},T.token);
const lo=await http('/auth/v1/logout?scope=global',{token:T.token});
const after=await rpc('coach_persona_save',{patch:{displayName:'Q83 staffC post-logout'}},T.token);
const user=await http('/auth/v1/user',{method:'GET',token:T.token});
const rd=await get('coach_persona?select=display_name',T.token);
out('V-ADV50-3/5',after.status===204?'FAIL(repro)':'PASS',`before ${before.status}; logout ${lo.status}; write-after ${after.status}; /user ${user.status} ${short(user.body,60)}; read-after ${rd.status} ${short(rd.body,80)}`);
// ADV27 brute
const em='qa-q83-anyuser@example.test';let first=null,codes={};
for(let i=1;i<=45;i++){const r=await http('/auth/v1/token?grant_type=password',{body:{email:em,password:'Wrong-'+i+'-pw!'}});codes[r.status]=(codes[r.status]||0)+1;if(r.status===429&&!first)first=i;}
const ok=await signin('anyUser').then(()=>'ok').catch(e=>e.message);
out('V-ADV27',first?'PASS':'FAIL(repro)',`codes ${JSON.stringify(codes)} first429=${first}; correct login after: ${ok}`);
// ADV26 enum
const ne='qa-q83-newenum-'+Date.now()+'@example.test';
const pw=(await import('node:fs')).readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const n1=await http('/auth/v1/signup',{body:{email:ne,password:pw}});const n2=await http('/auth/v1/signup',{body:{email:ne,password:pw}});
out('V-ADV26-1',n1.status===n2.status?'PASS':'FAIL(repro)',`new ${n1.status} ${n1.body?.access_token?'[session]':short(n1.body,80)}; existing ${n2.status} ${short(n2.body,100)}`);
const rc1=await http('/auth/v1/recover',{body:{email:'qa-q83-nobody-'+Date.now()+'@example.test'}});const rc2=await http('/auth/v1/recover',{body:{email:ne}});
out('V-ADV26-2',rc1.status===rc2.status?'PASS':'FAIL(repro)',`unknown ${rc1.status} ${short(rc1.body,80)}; existing ${rc2.status} ${short(rc2.body,100)}`);
// ADV25-3 burst
const ref=null;
const reqs=[];for(let i=0;i<100;i++)reqs.push(http('/rest/v1/rpc/record_page_event_by_ref',{body:{p_ref:'qa-q83-doesnotexist',p_event:'view'}}));
const rs=await Promise.all(reqs);const c={};rs.forEach(r=>c[r.status]=(c[r.status]||0)+1);
out('V-ADV25-3 (unknown ref, arg names guessed)','INFO',JSON.stringify(c)+' '+short(rs[0].body,120));
