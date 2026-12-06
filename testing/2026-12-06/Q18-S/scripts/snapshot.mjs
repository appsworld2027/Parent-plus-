// Owner X view of its own academy: used before/after probes to prove nothing changed.
import { signIn, load } from './lib.mjs'; import crypto from 'node:crypto'; import fs from 'node:fs';
const s=load(); const c=await signIn(s.emails.ownerX); const A=s.academyX; const out={};
const T=['academies','batches','students','student_contacts','enrolments','class_sessions','attendance','observations','observation_recipients','student_safety_notes','coach_photos','fee_invoice_balances','trial_requests','parent_coach_links','academy_payment_settings','batch_venue_notes'];
for(const t of T){ const q = t==='academies'? c.from(t).select('*') : c.from(t).select('*').eq('academy_id',A); const r=await q; out[t]= r.error? 'ERR '+r.error.message : r.data.map(x=>{const y={...x}; delete y.updated_at_ignored; return y;}).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1); }
out.rpc_safety=(await c.rpc('student_safety_flags',{target_academy:A})).data; out.rpc_assistants=(await c.rpc('list_assistants',{target_academy:A})).data; out.rpc_staff=(await c.rpc('list_staff',{target_academy:A})).data;
const ph=await c.storage.from('parentplus-coach-photos').download(s.photoX); out.photo_bytes=ph.data? (await ph.data.arrayBuffer()).byteLength : 'ERR '+ph.error?.message;
const j=JSON.stringify(out); const h=crypto.createHash('sha256').update(j).digest('hex');
const f=process.argv[2]; fs.writeFileSync(f, JSON.stringify({sha256:h, counts:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,Array.isArray(v)?v.length:v])) },null,1)); fs.writeFileSync(f+'.full.json', j);
console.log(h, JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,Array.isArray(v)?v.length:v]))));
