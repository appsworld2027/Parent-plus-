import {signin,rpc,get,short} from './q.mjs';
const c=await signin('qa-q75-owner@example.test');
for(const t of ['batch_announcements?select=*','announcements?select=*','class_announcements?select=*']){const r=await get(t,c.token);console.log(t,r.status,short(r.body).slice(0,900));}
