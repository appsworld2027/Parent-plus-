import {signin,get,short} from './q.mjs';
const c=await signin('qa-q74-owner@example.test');
const r=await get('class_sessions?select=*&order=starts_at',c.token);console.log(short(r).slice(0,1500));
