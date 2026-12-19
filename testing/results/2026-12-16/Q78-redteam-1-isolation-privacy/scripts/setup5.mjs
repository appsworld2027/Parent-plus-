import {login,rpc,raw,get} from './lib.mjs';
import fs from 'fs';import crypto from 'crypto';
const uuid=()=>crypto.randomUUID();
const show=(l,r)=>console.log(l,r.status,JSON.stringify(r.body).slice(0,500));
const f=new URL('./state.json',import.meta.url);const st=JSON.parse(fs.readFileSync(f));
const oa=await login('ownerA'), ob=await login('ownerB'), sc=await login('staffC');
const ob1=await get('observations?select=id,status,note',oa.token);show('obs',ob1);
for(const o of ob1.body){if(o.note.includes('DRAFTSECRET'))st.obsDraft=o.id;else if(o.note.includes('for A1'))st.obsPub=o.id;else st.obsPubB=o.id;}
const en=await get('enrolments?select=id,student_id',oa.token);show('enr',en);
for(const e of en.body){if(e.student_id===st.stuA1)st.enrA1=e.id;if(e.student_id===st.stuA2)st.enrA2=e.id;}
const inv=uuid();const today=new Date().toISOString().slice(0,10);
show('invoice',await rpc('create_fee_invoice',{target_academy:st.acadA,target_invoice:inv,target_enrolment:st.enrA1,month_start:today.slice(0,8)+'01',due_date:today,expected_fee_paise:50000},oa.token));st.invA1=inv;
const inv2=uuid();show('invoice2',await rpc('create_fee_invoice',{target_academy:st.acadA,target_invoice:inv2,target_enrolment:st.enrA2,month_start:today.slice(0,8)+'01',due_date:today,expected_fee_paise:50000},oa.token));st.invA2=inv2;
show('grant',await rpc('grant_staff_role',{target_academy:st.acadA,email_in:'qa-q78-staffcoach@example.test',role_in:'coach',batches_in:[st.batchA]},oa.token));
show('staffview',await rpc('my_staff_academy',{},sc.token));
show('pageA',await rpc('ensure_coach_page_draft',{p_activity:'QA Q78 Drawing',p_about:'About QA page',p_age_group:'6-10',p_area:'Test Area',p_price_note:'QA'},oa.token));
show('mypage',await rpc('get_my_coach_page',{},oa.token));
fs.writeFileSync(f,JSON.stringify(st,null,1));
