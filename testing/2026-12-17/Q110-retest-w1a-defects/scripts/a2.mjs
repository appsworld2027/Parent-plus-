import {load,save,rpc,get,http,rec,short,signin} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,F=s.flagoff;
const sv=await rpc('coach_persona_save',{patch:{displayName:'Priya Tutor',primary:'maths'}},F.token);
const g0=await get('coach_persona?select=prefs&user_id=eq.'+F.uid,F.token);
const pa=await http('/rest/v1/coach_persona?user_id=eq.'+F.uid,{method:'PATCH',body:{prefs:{space:true,primary:'maths',seededSpace:true}},token:F.token,headers:{Prefer:'return=representation'}});
const g=await get('coach_persona?select=prefs&user_id=eq.'+F.uid,F.token);
console.log('save',sv.status,short(sv.body),'before',short(g0.body),'patch',pa.status,short(pa.body),'after',short(g.body));
rec('QA-DEF-6328',JSON.stringify(g.body).includes('"space":true')?'STILL FAILS':(g0.body.length?'FIXED ON THIS BUILD':'BLOCKED'),`coach_persona_save ${sv.status}; prefs before ${short(g0.body,80)}; PATCH {space:true,seededSpace:true} HTTP ${pa.status} ${short(pa.body,120)}; prefs after ${short(g.body,120)}. Note V4+ is now on by default so the flag has no gating effect; the check is only whether REST can write the key.`,{surface:'coach_persona REST'});
// 6326 properly: invite for A's student, parent claims with wrong codes
const P=await signin('parenta');
const inv=await rpc('issue_parent_link_invite',{target_academy:A.academy,target_student:A.student,guardian_email:P.email},A.token);
console.log('invite',inv.status);
const one=await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex'),target_child:A.student},P.token);console.log('single wrong',one.status,short(one.body,200));
const cc={};const t0=Date.now();for(let i=0;i<40;i++){const x=await rpc('claim_parent_link',{invite_code:crypto.randomBytes(32).toString('hex')},P.token);const k=x.status+' '+short(x.body,90);cc[k]=(cc[k]||0)+1;}
console.log(cc,Date.now()-t0);
// does the right code still work after 40 wrong ones
const ok=await rpc('claim_parent_link',{invite_code:inv.body},P.token);console.log('right code after 40 wrong',ok.status,short(ok.body,100));
rec('QA-DEF-6326',Object.keys(cc).some(k=>k.startsWith('429')||/lock|too many|attempt/i.test(k))?'FIXED ON THIS BUILD':'STILL FAILS',`40 random wrong 64-hex codes as one parent: ${JSON.stringify(cc)} in ${Date.now()-t0}ms; then the correct code: HTTP ${ok.status} ${short(ok.body,80)} (still accepted = no lockout)`,{surface:'claim_parent_link RPC'});
