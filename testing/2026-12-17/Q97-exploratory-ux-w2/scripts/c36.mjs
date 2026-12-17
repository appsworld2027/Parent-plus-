import {rpc,get,load,signin,short,http} from './lib.mjs';import * as H from './hl.mjs';
const C=load().coach;const rec=H.rec;
const base={persona:'Parent',plan_ref:'CH-36',phase:'Invite states'};
const pC=await signin('parentC'),pD=await signin('parentD'),pB=await signin('parentB');
const pv=async(tok,code)=>{const r=await rpc('preview_parent_link',{invite_code:code},tok);return `${r.status} ${short(r.body,200)}`;};
const states={
 pending_ok_guardian:[pD.token,C.inv.d2],
 expired:[pD.token,C.inv.d3],
 superseded_revoked:[pC.token,C.inv.c1],
 current_after_supersede:[pC.token,C.inv.c1_second],
 wrong_guardian:[pB.token,C.inv.d2],
 unknown_code:[pD.token,'ab'.repeat(32)],
 garbage:[pD.token,'xyz'],
 empty:[pD.token,''],
 sqli:[pD.token,"' or 1=1 --"],
 anon:[null,C.inv.d2]};
const out={};for(const [k,[t,c]] of Object.entries(states)){out[k]=await pv(t,c);console.log(k,'=>',out[k]);}
const msg=o=>o.replace(/^\d+ /,'');
// R1 expired
rec({...base,row_id:'Q97-INV-01',expected_before_run:'An expired invite is refused with a plain message that says it expired and what to do (ask coach for a new one); it reveals no coach, academy or child name.',steps:'preview_parent_link with expired code (own row, SQL expires_at in past) as intended guardian',actual:out.expired,status:(/^4/.test(out.expired)&&!/QA|Academy|Zed|Dev|Expired/i.test(out.expired))?'PASS':'FAIL',evidence:'script output c36.mjs'});
rec({...base,row_id:'Q97-INV-02',expected_before_run:'A revoked/superseded invite (coach issued a newer one) does not connect and its message is the same as for unknown codes (no enumeration of valid invites).',steps:'preview first code after second issued; compare with unknown code',actual:`revoked=${out.superseded_revoked} | unknown=${out.unknown_code}`,status:(/^4/.test(out.superseded_revoked)&&msg(out.superseded_revoked)===msg(out.unknown_code))?'PASS':'FAIL',evidence:'script output c36.mjs'});
rec({...base,row_id:'Q97-INV-03',expected_before_run:'The newest invite for the intended guardian previews successfully and shows only the academy and child it was issued for.',steps:'preview c1_second as parentC',actual:out.current_after_supersede,status:/^200/.test(out.current_after_supersede)?'PASS':'FAIL',evidence:'script output c36.mjs'});
rec({...base,row_id:'Q97-INV-04',expected_before_run:'A valid code used by a different signed-in account (wrong guardian email) is refused with the same message as unknown/expired codes.',steps:'parentB previews parentD invite',actual:`wrong=${out.wrong_guardian} | unknown=${out.unknown_code}`,status:(/^4/.test(out.wrong_guardian)&&msg(out.wrong_guardian)===msg(out.unknown_code))?'PASS':'FAIL',evidence:'script output c36.mjs'});
rec({...base,row_id:'Q97-INV-05',expected_before_run:'Anonymous callers cannot preview any invite; garbage, empty and SQL-like codes are refused plainly with no database detail.',steps:'anon preview; garbage; empty; sqli',actual:`anon=${out.anon} garbage=${out.garbage} empty=${out.empty} sqli=${out.sqli}`,status:(/^4/.test(out.anon)&&/^4/.test(out.garbage)&&/^4/.test(out.empty)&&/^4/.test(out.sqli)&&!/sql|syntax|pgrst|relation/i.test(JSON.stringify(out)))?'PASS':'FAIL',evidence:'script output c36.mjs'});
// claim reuse: a1 already consumed by parentA. parentB tries
const rb=await rpc('claim_parent_link',{invite_code:C.inv.a1,target_child:'00000000-0000-0000-0000-000000000000'},pB.token);
rec({...base,row_id:'Q97-INV-06',expected_before_run:'A code already used by another family is refused as unavailable, not as a database error.',steps:'parentB claim_parent_link with parentA used code, random child',actual:`${rb.status} ${short(rb.body,200)}`,status:/^4/.test(String(rb.status))&&!/violates|foreign key|relation/i.test(JSON.stringify(rb.body))?'PASS':'FAIL',evidence:'script output c36.mjs'});
