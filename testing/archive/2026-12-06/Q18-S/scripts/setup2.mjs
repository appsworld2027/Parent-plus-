import { signIn, load, save } from './lib.mjs';
import { randomUUID as u } from 'node:crypto';
const s=load(); const log=(k,r)=>console.log(k, r.error? 'ERR '+r.error.message : JSON.stringify(r.data)?.slice(0,200));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
for (const K of ['X','Y']) {
  const c=await signIn(s.emails['owner'+K]); const A=s['academy'+K], st=s['students'+K][0];
  const path=`${A}/student/${st}/${u()}.png`;
  log('upload '+K, await c.storage.from('parentplus-coach-photos').upload(path,png,{contentType:'image/png',upsert:false}));
  log('attach '+K, await c.rpc('attach_coach_photo',{target_academy:A,entity_kind:'student',target_entity:st,target_path:path,expected_path:null}));
  s['photo'+K]=path;
  const ob=u(); log('observation '+K, await c.rpc('save_observation',{target_academy:A,target_observation:ob,expected_revision:0,target_batch:s['batch'+K],target_session:null,audience_kind:'student',recipient_ids:[st],note_text:`Q28 ${K} private coach note about ${K==='X'?'Ria':'Kabir'}`,desired_status:'draft'}));
  s['obs'+K]=ob;
  const en=await c.from('enrolments').select('id').eq('student_id',st).maybeSingle(); s['enrol'+K]=en.data?.id; log('enrol '+K,en);
  const inv=u(); const m=new Date(); const ms=`${m.getUTCFullYear()}-${String(m.getUTCMonth()+1).padStart(2,'0')}-01`;
  log('invoice '+K, await c.rpc('create_fee_invoice',{target_academy:A,target_invoice:inv,target_enrolment:s['enrol'+K],month_start:ms,due_date:ms,expected_fee_paise:150000})); s['invoice'+K]=inv;
  log('payset '+K, await c.rpc('set_academy_payment_settings',{target_academy:A,vpa_in:`q28${K.toLowerCase()}@okfakebank`,payee_in:`QA Q28 ${K}`}));
  log('trial '+K, await c.rpc('log_trial_request',{target_batch:s['batch'+K],name_in:`Trial child ${K} Test`,phone_in:'+91 90000 11111',note_in:'Q28 trial note'}));
  log('holiday '+K, await c.rpc('add_academy_holiday',{target_academy:A,on_in:'2026-12-25',name_in:'Q28 holiday'}));
  log('followup '+K, await c.rpc('add_followup',{target_academy:A,title_in:'Q28 followup',kind_in:'general',student_in:st,due_in:'2026-12-20'}));
  log('coachpage '+K, await c.rpc('save_coach_page',{p_activity:'Chess',p_about:'Q28 test page',p_age_group:'7-12',p_area:'Indiranagar',p_price_note:'Rs 1500/month'}));
  log('venue '+K, await c.rpc('save_venue_note',{target_batch:s['batch'+K],venue_in:'Q28 hall',rent_in:'Rs 5000'}));
  log('safetycard '+K, await c.rpc('save_student_safety_card',{target_student:st,contact_text:'Q28 emergency contact +91 90000 22222',pickup_text:'Q28 pickup by aunt',consent:true}));
}
save(s);
