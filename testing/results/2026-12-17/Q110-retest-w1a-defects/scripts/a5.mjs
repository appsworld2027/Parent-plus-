import {load,save,rpc,get,http,rec,short} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera,B=s.ownerb;const sh=(l,r)=>console.log(l,r.status,short(r.body,260));
for(const [k,o,slug] of [['ownera',A,'qa-q110-maths-a'],['ownerb',B,'qa-q110-maths-b']]){
 sh(k+' ensure',await rpc('ensure_coach_page_draft',{p_activity:'Maths',p_about:'Friendly maths tutor for school children in small groups',p_age_group:'8-12',p_area:'Fictionalpura',p_price_note:'Fees on request'},o.token));
 sh(k+' v2',await rpc('save_coach_page_v2',{p:{slug,experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},o.token));
 const p=await rpc('publish_coach_page',{},o.token);sh(k+' publish',p);o.slug=slug;o.pageToken=p.body?.token;o.pub=p.body;}
save(s);
