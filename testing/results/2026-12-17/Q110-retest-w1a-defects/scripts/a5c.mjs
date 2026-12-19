import {load,save,rpc,short} from './lib.mjs';
const s=load();
for(const [o,sl] of [[s.ownera,'brightmaths-rs-1217'],[s.ownerb,'brightmaths-kp-1217']]){
 await rpc('save_coach_page_v2',{p:{slug:sl,experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},o.token);
 const p=await rpc('publish_coach_page',{},o.token);console.log(p.status,p.body.published,p.body.status,p.body.token&&p.body.token.length,JSON.stringify(p.body.field_errors));
 o.slug=sl;o.pageToken=p.body?.token;}
save(s);
