import {http} from './lib.mjs';
for(const [e,p] of [['qa-q119-pw5@example.test','abcde'],['qa-q119-pw6@example.test','abcdef']]){
 let r;for(let i=0;i<4;i++){r=await http('/auth/v1/signup',{body:{email:e,password:p}});if(![504,599].includes(r.status))break;}
 console.log(p.length,r.status,JSON.stringify(r.body).slice(0,200).replace(/eyJ[\w.-]+/g,'[jwt]'));}
