import {signIn,em,load} from './lib.mjs'; const s=load(); const c=await signIn(em('ownerx'));
const r=await c.from('students').select('*').eq('academy_id',s.academyX); console.log(r.error?.message); for(const x of r.data) console.log(JSON.stringify(x).slice(0,600));
