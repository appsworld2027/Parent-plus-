import { signIn, client, load } from './lib.mjs'; import fs from 'node:fs';
const s=load(); const out={}; const cE=await signIn(s.emails.parentE);
for(const ep of ['http://169.254.169.254/latest/meta-data/','https://127.0.0.1:5432/x','https://evil.example.test/push']){ const r=await cE.rpc('save_push_subscription',{push_endpoint:ep,push_p256dh:'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U',push_auth:'tBHItJI5svbpez7KI4CCXg'}); out['push '+ep]=r.error?.message??('accepted '+JSON.stringify(r.data)); if(!r.error) await cE.rpc('remove_push_subscription',{push_endpoint:ep}); }
const a=client();
out.shared_page_random=(await a.rpc('get_shared_coach_page',{p_token:'0'.repeat(32)})).data;
out.shared_page_sqli=(await a.rpc('get_shared_coach_page',{p_token:"' or 1=1 --"})).data;
const v=await a.rpc('submit_visitor_request',{p_token:'0'.repeat(32),child_in:'Q28 child',phone_in:'+91 90000 44444',note_in:'q28'}); out.visitor_bad_token=v.error?.message??JSON.stringify(v.data);
// oversized text (P1 Q7 rows: oversized input refused)
const cX=await signIn(s.emails.ownerX); const big='A'.repeat(20000);
const o=await cX.rpc('save_student_safety_note',{target_student:s.studentsX[1],note_text:big}); out.oversized_safety_note=o.error?.message??'accepted';
const h=await cX.rpc('add_academy_holiday',{target_academy:s.academyX,on_in:'2026-12-26',name_in:big}); out.oversized_holiday=h.error?.message??'accepted '+JSON.stringify(h.data);
const vn=await cX.rpc('save_venue_note',{target_batch:s.batchX,venue_in:big,rent_in:'x'}); out.oversized_venue=vn.error?.message??'accepted';
const ann=await cX.rpc('preview_batch_announcement',{target_batch:s.batchX}); out.announcement_preview=JSON.stringify(ann.data)?.slice(0,300)??ann.error?.message;
// decide_provider_profile by a normal coach (takes a user id; CP-11)
const cY=await signIn(s.emails.ownerY); const d=await cY.rpc('decide_provider_profile',{p_user:s.ownerYUser,p_decision:'approved',p_reason:'self',p_submitted_at:new Date().toISOString()}); out.self_verify=d.error?.message??'ACCEPTED '+JSON.stringify(d.data);
const q=await cY.rpc('list_provider_review_queue'); out.review_queue_as_coach=q.error?.message??('rows '+(q.data?.length??0));
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
