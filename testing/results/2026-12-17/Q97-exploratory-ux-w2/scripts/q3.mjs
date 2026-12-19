import {rpc,get,load,signin,short} from './lib.mjs';
const pa=await signin('parentA');let r=await rpc('get_parent_coach_connections',{},pa.token);console.log(short(r.body,500));
const C=load().coach;r=await rpc('list_message_inbox',{},C.token);console.log('inbox',r.status,short(r.body,400));
