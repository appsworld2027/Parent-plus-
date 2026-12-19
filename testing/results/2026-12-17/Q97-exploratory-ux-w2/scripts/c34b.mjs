import {rpc,get,load,signin,short} from './lib.mjs';
const C=load().coach;await signin('coach');
const cur=await get('observations?select=*&id=eq.'+C.o.pubA1.id,C.token);console.log(short(cur.body,500));
const pB=await signin('parentB');const fb=await get('parent_feedback_feed?select=child_id,body,note&limit=5',pB.token);console.log(short(fb.body,300));
