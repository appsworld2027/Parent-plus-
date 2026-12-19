import {load,get,short} from './lib.mjs';
const s=load();for(const k of Object.keys(s)){const r=await get('academies?select=name&limit=1',s[k].token);const exp=JSON.parse(Buffer.from(s[k].token.split('.')[1],'base64url')).exp;console.log(k,r.status,short(r.body,80),'exp in min',Math.round((exp*1000-Date.now())/60000));}
