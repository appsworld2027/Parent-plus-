import {signin,rpc,get,short,http} from './q.mjs';
const c=await signin('qa-q94-big@example.test');
const acad=(await get('academies?select=id&limit=1',c.token)).body[0].id;
let t=Date.now();const r=await rpc('coach_overview_summary',{p_academy:acad,p_tz:'Asia/Kolkata',p_now:new Date().toISOString()},c.token);
console.log('rpc status',r.status,'ms',Date.now()-t,Array.isArray(r.body)?'':Object.entries(r.body||{}).map(([k,v])=>k+':'+(Array.isArray(v)?v.length:v)).join(' ').slice(0,300));
// paged read of past, not cancelled sessions
t=Date.now();let n=0,pages=0;for(let f=0;;f+=1000){const q=await http(`/rest/v1/class_sessions?select=id&academy_id=eq.${acad}&status=neq.cancelled&starts_at=lte.${encodeURIComponent(new Date().toISOString())}&order=starts_at,id&limit=1000&offset=${f}`,{method:'GET',token:c.token});pages++;if(!Array.isArray(q.body)){console.log('page err',q.status,short(q.body).slice(0,100));break;}n+=q.body.length;if(q.body.length<1000)break;}
console.log('paged past sessions',n,'pages',pages,'ms',Date.now()-t);
