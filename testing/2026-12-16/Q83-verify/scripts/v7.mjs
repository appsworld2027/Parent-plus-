import {load,save,rpc,get,out,http,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,PA=s.parentA,PB=s.parentB;
const en=await get('enrolments?select=id&batch_id=eq.'+A.batch,A.token);const enr=en.body[0].id;
const mk=exp=>rpc('create_fee_invoice',{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:enr,month_start:'2027-02-01',due_date:'2027-02-10',expected_fee_paise:exp},A.token);
const g=await mk(100000);out('V-ADV11-20 control',g.status,short0(g.body)+' '+g.ms+'ms');
const w=await http('/rest/v1/rpc/create_fee_invoice',{body:{target_academy:A.academy,target_invoice:crypto.randomUUID(),target_enrolment:enr,month_start:'2027-03-01',due_date:'2027-03-10',expected_fee_paise:1},token:A.token,timeout:150000});
out('V-ADV11-20',w.status===400?'PASS':'FAIL(repro)',`tampered fee: HTTP ${w.status} after ${w.ms}ms ${String(typeof w.body==='string'?w.body:JSON.stringify(w.body)).slice(0,100)}`);
function short0(b){return (typeof b==='string'?b:JSON.stringify(b)).slice(0,60)}
s.enr=enr;s.inv=g.body;save(s);
// voice-retention
for(const [n,h] of [['anon',{}],['parentJWT',{authorization:'Bearer '+PA.token}],['otherCoachJWT',{authorization:'Bearer '+B.token}]]){
 const r=await http('/functions/v1/voice-retention',{body:{},headers:h});out('V-ADV46 voice-retention '+n,r.status===200?'FAIL(repro)':'PASS',`HTTP ${r.status} ${JSON.stringify(r.body).slice(0,120)}`);}
