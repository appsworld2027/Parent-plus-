import fs from 'fs';import crypto from 'crypto';
const U='https://zcgcnycnanqkbdlwojln.supabase.co',K='sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5';
const PW=fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/secrets/qa_pool.pw','utf8').trim();
const T=()=>AbortSignal.timeout(60000);
async function auth(p,b){for(let i=0;i<4;i++){try{const r=await fetch(U+'/auth/v1/'+p,{method:'POST',headers:{apikey:K,'content-type':'application/json'},body:JSON.stringify(b),signal:T()});const t=await r.text();try{return JSON.parse(t)}catch{}}catch{}await new Promise(z=>setTimeout(z,15000))}return {}}
async function login(e){let j=await auth('token?grant_type=password',{email:e,password:PW});if(!j.access_token){await auth('signup',{email:e,password:PW});j=await auth('token?grant_type=password',{email:e,password:PW});}return j.access_token}
async function rpc(n,a,jwt){const r=await fetch(U+'/rest/v1/rpc/'+n,{method:'POST',headers:{apikey:K,authorization:'Bearer '+jwt,'content-type':'application/json'},body:JSON.stringify(a),signal:T()});const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return [r.status,typeof j==='string'?j.slice(0,120):JSON.stringify(j).slice(0,200)]}
async function rest(path,jwt,method='GET',body){const r=await fetch(U+'/rest/v1/'+path,{method,headers:{apikey:K,authorization:'Bearer '+jwt,'content-type':'application/json',prefer:'return=representation,resolution=merge-duplicates'},body:body?JSON.stringify(body):undefined,signal:T()});const t=await r.text();return [r.status,t.slice(0,300)]}
const owner=await login('qa-q116-owner@example.test'),coach=await login('qa-q116-coach@example.test'),admin=await login('qa-q116-admin@example.test');
const mk=await rpc('create_academy',{academy_name:'Q116 Academy',owner_name:'Q116 Owner'},owner);console.log('create_academy',mk);
const ac=JSON.parse(mk[1]).id; if(!ac){console.log('no academy');process.exit()}
const bid=crypto.randomUUID();console.log('batch',await rest('batches?on_conflict=id',owner,'POST',{id:bid,academy_id:ac,name:'Maths Q116',room:'',monthly_fee_paise:50000}));
console.log('student',await rpc('save_student_profile',{target_academy:ac,target_student:crypto.randomUUID(),student_name:'Aarav Q116',age_years:9,guardian_name:'Guardian Q116',guardian_email:'',guardian_phone:'',batch_ids:[bid],student_level:'unassessed'},owner));
const st=await rest('students?select=id&academy_id=eq.'+ac,owner);console.log('students',st);const sid=JSON.parse(st[1])[0]?.id;
console.log('safety note',await rpc('save_student_safety_note',{target_student:sid,note_text:'Peanut allergy: keep inhaler'},owner));
console.log('D-04 grant unknown email',await rpc('grant_staff_role',{target_academy:ac,email_in:'qa-q116-nobody-xyz@example.test',role_in:'coach',batches_in:[bid]},owner));
console.log('grant coach',await rpc('grant_staff_role',{target_academy:ac,email_in:'qa-q116-coach@example.test',role_in:'coach',batches_in:[bid]},owner));
console.log('grant admin',await rpc('grant_staff_role',{target_academy:ac,email_in:'qa-q116-admin@example.test',role_in:'admin',batches_in:[]},owner));
console.log('list_pending_changes',await rpc('list_pending_changes',{target_academy:ac},owner));
console.log('COACH staff_batch_list',await rpc('staff_batch_list',{target_academy:ac},coach));
console.log('COACH student_safety_flags',await rpc('student_safety_flags',{target_academy:ac},coach));
console.log('COACH get_student_safety_card',await rpc('get_student_safety_card',{target_student:sid},coach));
console.log('COACH announcement_audience',await rpc('announcement_audience',{target_academy:ac,target_batch:bid},coach));
console.log('COACH students read',await rest('students?select=id,name&academy_id=eq.'+ac,coach));
console.log('ADMIN student_safety_flags',await rpc('student_safety_flags',{target_academy:ac},admin));
console.log('ADMIN save_observation',await rpc('save_observation',{},admin));
console.log('ADMIN create_fee_invoice',await rpc('create_fee_invoice',{target_academy:ac},admin));
fs.writeFileSync('ctx.json',JSON.stringify({ac,bid,sid}));
