import {rpc,load,save,short} from './lib.mjs';const s=load();const O=s.owner;
let r=await rpc('save_coach_page',{p_activity:'Maths',p_about:'Maths lessons for children in small groups every week.',p_age_group:'8 to 12 years',p_area:'Fictionalpura area',p_price_note:''},O.token);console.log('save',r.status,short(r.body,100));
r=await rpc('save_coach_page_v2',{p:{slug:'qa-q123-maths',experience:'Five years teaching maths',philosophy:'Patient and clear',qualifications:'B.Ed',teaching_modes:['home'],programmes:[],contact_channels:['whatsapp']}},O.token);console.log('v2',r.status,short(r.body,150));
r=await rpc('publish_coach_page',{},O.token);console.log('pub',r.status,short(r.body,150));
