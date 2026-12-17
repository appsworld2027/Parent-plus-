import {load,save,rpc,get,short} from './lib.mjs';import crypto from 'node:crypto';
const s=load();const A=s.ownera;
const sess=(await get('class_sessions?select=id&batch_id=eq.'+A.batch+'&order=starts_at.desc&limit=1',A.token)).body[0].id;
const oid=crypto.randomUUID();
const so=await rpc('save_observation',{target_academy:A.academy,target_observation:oid,expected_revision:0,target_batch:A.batch,target_session:sess,audience_kind:'student',recipient_ids:[A.student],note_text:'Q110 note: Kid mixed two colours well today and tried a new brush.',desired_status:'recorded'},A.token);console.log('obs',so.status,short(so.body,200));
const qr=await rpc('queue_parent_feedback',{target_academy:A.academy,target_observation:so.body.id||oid,expected_revision:so.body.revision||1,target_request:crypto.randomUUID(),selected_students:[A.student],selected_media:[]},A.token);console.log('queue',qr.status,short(qr.body,300));
