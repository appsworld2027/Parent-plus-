import {signin,get,short} from './lib.mjs';
const t=await signin('tutor');
for(const tb of ['students','guardians','guardian_contacts','enrolments','batches']){const r=await get(tb+'?select=*&limit=10',t.token);console.log(tb,r.status,short(r.body,700));}
