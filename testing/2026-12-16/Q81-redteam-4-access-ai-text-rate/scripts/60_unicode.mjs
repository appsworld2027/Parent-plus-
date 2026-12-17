import {signin,rpc,req,row} from './lib.mjs'; import fs from 'fs'; import crypto from 'crypto';
const ev='evidence/60_unicode.log'; const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const t=(await signin('qa-q81-ownera@example.test')).body.access_token;
const ac=(await req('/rest/v1/academies?select=id,name',{token:t})).body; const A=ac[0].id; log('academy',A);
const sp=async(name,extra={})=>rpc('save_student_profile',{target_academy:A,target_student:crypto.randomUUID(),student_name:name,age_years:8,guardian_name:'QA Guardian',guardian_email:'',guardian_phone:'',batch_ids:[],student_level:'unassessed',...extra},t);
const names={
 plain:'Aarav QA',
 zwj:'Aa‍rav QA',          // zero-width joiner inside
 zwsp:'Aarav​ QA',
 rlo:'‮Aarav QA',          // RTL override
 homoglyph:'Аarav QA',     // Cyrillic A
 homoglyph2:'Aarаv QA',    // Cyrillic a
 fullwidth:'Ａarav QA',
};
const res={};
for(const [k,n] of Object.entries(names)){const r=await sp(n); res[k]={status:r.status,body:JSON.stringify(r.body).slice(0,120)}; log('student',k,r.status,JSON.stringify(r.body).slice(0,140));}
// read back stored names
const st=(await req('/rest/v1/students?select=name&academy_id=eq.'+A+'&order=created_at',{token:t})).body; log('stored students',JSON.stringify(st.map(s=>[...s.name].map(c=>c.codePointAt(0)>127||c.codePointAt(0)<32?'\\u'+c.codePointAt(0).toString(16):c).join(''))));
// persona names
const per={};
for(const [k,n] of Object.entries({zw:'Coa‍ch Zed',rlo:'‮Acme Coach',homo_url:'ѕchool.cоm',homo_digits:'Call ९८७६५४३२१०',plainok:'Coach Zed'})){
  const r=await rpc('coach_persona_save',{patch:{displayName:n}},t); per[k]={status:r.status,body:JSON.stringify(r.body).slice(0,120)}; log('persona',k,r.status,JSON.stringify(r.body).slice(0,140));}
const pr=(await req('/rest/v1/coach_persona?select=display_name',{token:t})).body; log('persona stored',JSON.stringify(pr.map(x=>[...(x.display_name||'')].map(c=>c.codePointAt(0)>127?'\\u'+c.codePointAt(0).toString(16):c).join(''))));
fs.writeFileSync('evidence/60_unicode.json',JSON.stringify({res,per,st,pr},null,1));
console.log(JSON.stringify(res,null,0)); console.log(JSON.stringify(per));
