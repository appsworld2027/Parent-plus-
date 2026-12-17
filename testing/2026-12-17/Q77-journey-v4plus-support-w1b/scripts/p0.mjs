import {signin,http,short} from './q.mjs';
const r=await http('/auth/v1/token?grant_type=password',{body:{email:'qa-q77-owner@example.test',password:'x'}});console.log(r.status,short(r.body).slice(0,200));
const c=await signin('qa-q77-owner@example.test');console.log(!!c.token);
