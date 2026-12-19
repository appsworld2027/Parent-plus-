import {http,PW} from './lib.mjs';
process.env.TMO=8000;
for(let i=0;i<12;i++){const r=await http('/auth/v1/token?grant_type=password',{body:{email:'qa-q96-tutor@example.test',password:PW}});console.log(new Date().toISOString().slice(11,19),r.status);if(r.status===200)process.exit(0);await new Promise(r=>setTimeout(r,8000));}
