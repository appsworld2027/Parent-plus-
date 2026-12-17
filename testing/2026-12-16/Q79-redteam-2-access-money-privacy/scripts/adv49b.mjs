import {load,rpc,get,T,P,short} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA,pB=s.parentB,cs=s.coachStaff;
const reportId='7b085761-93c3-4062-aad5-de4733a9a9fd';
await T('Q79-ADV49-02b','ADV-49','all non-operators','Support RPC','advance_parent_support_report with a REAL report id denied (42501 Support access required) for every non-operator, including the reporter and the reported coach','advance as 6 identities (re-run of -02 with real id)',async()=>{
 const o={};let bad=false;for(const [n,t] of Object.entries({coachA:A.token,coachB:B.token,parentB:pB.token,anon:undefined,staffCoach:cs.token,parentA:pA.token})){const r=await rpc('advance_parent_support_report',{target_report:reportId,next_state:'in_review'},t);o[n]=r.status+(r.body?.message?':'+r.body.message.slice(0,25):'');if(r.status===200)bad=true;}
 return P(!bad,JSON.stringify(o),'non-operator advanced a report','S1');});
await T('Q79-ADV49-03b','ADV-49','all roles','Report table REST','family_thread_reports is not directly readable by any non-operator role incl. reporter (read only via operator RPC): all 403/401','GET table as 6 identities (re-assessed -03: reporter direct read is also denied)',async()=>{
 const o={};for(const [n,t] of Object.entries({coachA:A.token,coachB:B.token,parentB:pB.token,anon:undefined,staffCoach:cs.token,parentA:pA.token})){const r=await get('family_thread_reports?select=id',t);o[n]=r.status;}
 return P(Object.values(o).every(v=>v===401||v===403),JSON.stringify(o),'report table readable','S1');});
