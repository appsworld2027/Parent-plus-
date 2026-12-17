import * as H from './hl.mjs';import {http,short} from './lib.mjs';
const r=await http('/rest/v1/rpc/public_coach_page_v2',{body:{page_ref:'qa76-art-studio'}});console.log('anon rpc',r.status,short(r.body,200));
const r2=await http('/rest/v1/rpc/public_coach_page_v2',{body:{ref:'qa76-art-studio'}});console.log('anon rpc ref',r2.status,short(r2.body,120));
const br=await H.launch();const c=await H.ctx(br);const p=await c.newPage();
await p.goto(H.BASE+'/c/qa76-art-studio');await p.waitForTimeout(5000);
console.log('guest page:',(await H.body(p)).slice(0,160));await H.shot(p,'V76-J-GU-1-R01','guest');
console.log('robots after JS:',await p.evaluate(()=>[...document.querySelectorAll('meta[name=robots]')].map(m=>m.content)));
const html=await (await fetch(H.BASE+'/c/qa76-art-studio')).text();console.log('server robots:',html.match(/<meta name="robots"[^>]*>/g));
await br.close();
