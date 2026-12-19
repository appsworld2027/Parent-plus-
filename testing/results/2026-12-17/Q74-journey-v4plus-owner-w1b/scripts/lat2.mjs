import {signin,get,rpc,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
const a=(await get('academies?select=id,name',c.token)).body;console.log(a);
for(let i=0;i<4;i++){const t=Date.now();const r=await rpc('save_student_profile',{target_academy:a[0].id,target_student:crypto.randomUUID(),student_name:'LatProbe'+i,age_years:null,guardian_name:'',guardian_email:'',guardian_phone:'',batch_ids:[],student_level:'unassessed'},c.token);console.log('save',r.status,Date.now()-t,'ms',short(r.body).slice(0,120));}
