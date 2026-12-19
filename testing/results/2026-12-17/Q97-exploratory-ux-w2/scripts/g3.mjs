import {rpc,load,signin,short,http} from './lib.mjs';import * as H from './hl.mjs';
await signin('coach');const C=load().coach;const j=C.token;
let r=await rpc('save_coach_page_v2',{p:{slug:'qa97-art-studio',experience:'Five years teaching art.',qualifications:'Diploma in fine arts',philosophy:'Every child can draw.',teaching_modes:['offline'],programmes:[{name:'Sketching basics',outcomes:['Hold a pencil well']}],contact_channels:['whatsapp']}},j);console.log('v2',r.status,short(r.body,150));
r=await rpc('publish_coach_page',{},j);console.log('publish',r.status,short(r.body,200));
const g=await rpc('get_shared_coach_page',{p_slug:'qa97-art-studio'},null);console.log('guestRPC',g.status,short(g.body,300));
const b=await H.launch();const c=await H.ctx(b);const p=await c.newPage();
for(const u of ['/c/qa97-art-studio','/c/does-not-exist-zzz','/c/']){await p.goto(H.BASE+u);await p.waitForTimeout(4500);console.log('##',u,'|',(await H.body(p)).slice(0,450));await H.shot(p,'G3',u.replace(/\W/g,'_'));}
await b.close();
