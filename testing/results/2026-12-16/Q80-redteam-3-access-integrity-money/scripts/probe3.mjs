import {load,rpc,short} from './lib.mjs';
const s=load();const r=await rpc('publish_coach_page',{},s.ownerB.token);console.log(JSON.stringify(r.body).slice(-500));
