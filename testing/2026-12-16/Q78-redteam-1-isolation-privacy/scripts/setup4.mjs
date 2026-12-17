import {login,rpc,raw,get} from './lib.mjs';
import fs from 'fs';import crypto from 'crypto';
const uuid=()=>crypto.randomUUID();
const show=(l,r)=>console.log(l,r.status,JSON.stringify(r.body).slice(0,500));
const f=new URL('./state.json',import.meta.url);const st=JSON.parse(fs.readFileSync(f));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA'), pb=await login('parentB'), sc=await login('staffC');
st.reqA='22e2d720-710d-4e65-8f1d-d0d2beb99eec';st.reqB='e34e9ada-ee88-48a1-977b-2d85a92bbb9d';
show('appA',await rpc('review_parent_connection_request',{target_request:st.reqA,approve:true},oa.token));
show('appB',await rpc('review_parent_connection_request',{target_request:st.reqB,approve:true},oa.token));
// session
const sess=uuid();const b=new Date(Date.now()-3600e3).toISOString(),e=new Date(Date.now()-1800e3).toISOString();
show('session',await rpc('save_class_session',{target_academy:st.acadA,target_session:sess,target_batch:st.batchA,begins_at:b,finishes_at:e,class_room:'Hall',class_status:'scheduled'},oa.token));st.sessA=sess;
// observations
const o1=uuid(),o2=uuid(),o3=uuid();
show('obsDraft',await rpc('save_observation',{target_academy:st.acadA,target_observation:o1,expected_revision:0,target_batch:st.batchA,target_session:null,audience_kind:'student',recipient_ids:[st.stuA1],note_text:'QADRAFTSECRET Q78 draft note for A1',desired_status:'draft'},oa.token));st.obsDraft=o1;
const r2=await rpc('save_observation',{target_academy:st.acadA,target_observation:o2,expected_revision:0,target_batch:st.batchA,target_session:null,audience_kind:'student',recipient_ids:[st.stuA1],note_text:'QAPUBLISHED Q78 note for A1',desired_status:'recorded'},oa.token);show('obsRec',r2);st.obsPub=o2;
show('queue',await rpc('queue_parent_feedback',{target_academy:st.acadA,target_observation:o2,expected_revision:r2.body?.revision??1,target_request:o2,selected_students:[st.stuA1],selected_media:[]},oa.token));
const r3=await rpc('save_observation',{target_academy:st.acadA,target_observation:o3,expected_revision:0,target_batch:st.batchA,target_session:null,audience_kind:'student',recipient_ids:[st.stuA2],note_text:'QAPUBLISHED Q78 note for A2 (parent B only)',desired_status:'recorded'},oa.token);show('obsRec2',r3);st.obsPubB=o3;
show('queue2',await rpc('queue_parent_feedback',{target_academy:st.acadA,target_observation:o3,expected_revision:r3.body?.revision??1,target_request:o3,selected_students:[st.stuA2],selected_media:[]},oa.token));
fs.writeFileSync(f,JSON.stringify(st,null,1));
