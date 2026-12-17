import {rpc,load,short} from './lib.mjs';const s=load();const O=s.owner;
let r=await rpc('save_coach_page_v2',{p:{slug:'qa-maths-lessons',experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},O.token);
r=await rpc('publish_coach_page',{},O.token);console.log('qa-maths-lessons',r.body.published,JSON.stringify(r.body.field_errors));
