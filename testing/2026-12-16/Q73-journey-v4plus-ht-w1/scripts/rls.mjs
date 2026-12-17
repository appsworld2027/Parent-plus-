import {signin,get,http,rpc,short} from './q.mjs';
import fs from 'fs';
const c=await signin('qa-q73-coach@example.test');const pa=await signin('qa-q73-parenta@example.test');
const tables=['coach_persona','growth_scenarios','saved_items','session_plans','coach_faq','page_daily_stats','product_events','coach_page_snapshot','coach_pages','visitor_requests','observations','fee_invoices'];
const out=[];
async function anon(path){const r=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/rest/v1/'+path,{headers:{apikey:'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5'}});const t=await r.text();return {status:r.status,len:t.length,body:t.slice(0,120)};}
for(const t of tables){const own=await get(t+'?select=*&limit=50',c.token);const par=await get(t+'?select=*&limit=50',pa.token);const an=await anon(t+'?select=*&limit=5');
 out.push({t,coach:Array.isArray(own.body)?own.body.length:own.status+':'+(own.body.code||''),parentA:Array.isArray(par.body)?par.body.length:par.status+':'+(par.body.code||''),anon:an.status+':'+(an.body.startsWith('[')?an.body.slice(0,60):an.body.slice(0,60))});}
console.log(JSON.stringify(out,null,1));fs.writeFileSync('../evidence/Q73-J8-15--rls-reads.json',JSON.stringify(out,null,1));
// writes
const w1=await http('/rest/v1/coach_persona?user_id=eq.'+c.uid,{method:'PATCH',body:{display_name:'HACK'},token:pa.token});
const w2=await rpc('coach_persona_save',{patch:{displayName:'HACK2'}},pa.token);
const w3=await rpc('coach_persona_save',{patch:{space:true}},c.token);
console.log('parent patch coach_persona',w1.status,short(w1.body).slice(0,100));console.log('parentA coach_persona_save own',w2.status,short(w2.body).slice(0,100));console.log('coach save space key',w3.status,short(w3.body).slice(0,160));
const a1=await http('/rest/v1/rpc/get_my_coach_page',{body:{}});
console.log('anon get_my_coach_page',a1.status,short(a1.body).slice(0,120));
const chk=(await get('coach_persona?select=display_name,prefs',c.token)).body[0];console.log('coach persona after attacks',JSON.stringify(chk).slice(0,200));
fs.writeFileSync('../evidence/Q73-J8-15--rls-writes.txt',[w1.status,w2.status,w3.status,a1.status,short(w1.body),short(w3.body),short(a1.body)].join('\n'));
