import {http,PW,short} from './lib.mjs';
for(let i=0;i<3;i++){const t=Date.now();const r=await http('/auth/v1/token?grant_type=password',{body:{email:'qa-q96-tutor@example.test',password:PW}});console.log(r.status,Date.now()-t,short(r.body,100));}
