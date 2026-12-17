import {rpc,row,sleep} from './lib.mjs'; import fs from 'fs'; import crypto from 'crypto';
const ev='evidence/30_rpc.log'; const log=(...a)=>fs.appendFileSync(ev,a.join(' ')+'\n');
const hex=n=>crypto.randomBytes(n).toString('hex'); const alnum64=()=>crypto.randomBytes(48).toString('base64').replace(/[^A-Za-z0-9]/g,'').padEnd(64,'a').slice(0,64);
const med=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
// discover candidate real slugs: look for published pages via anon? Use SQL later. First probe unknown refs.
const unknownRefs=[];for(let i=0;i<50;i++){unknownRefs.push(i%2?alnum64():'coach-'+hex(4));}
const faq=[],ev1=[];const shapes=new Set();let codes=new Set();
for(const r of unknownRefs){const a=await rpc('get_shared_coach_faq_by_ref',{p_ref:r});faq.push(a.ms);shapes.add(a.status+':'+JSON.stringify(a.body));const b=await rpc('record_page_event_by_ref',{p_ref:r,p_kind:'view'});ev1.push(b.ms);shapes.add('ev '+b.status+':'+JSON.stringify(b.body));}
log('unknown refs: distinct shapes',[...shapes].join(' || '));
log('faq ms median',med(faq),'max',Math.max(...faq),' event ms median',med(ev1),'max',Math.max(...ev1));
fs.writeFileSync('evidence/30_rpc_unknown.json',JSON.stringify({faq,ev1}));
console.log([...shapes],med(faq),med(ev1));
