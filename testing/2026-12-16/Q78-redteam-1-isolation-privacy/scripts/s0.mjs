import {login,accts} from './lib.mjs';
for(const k of Object.keys(accts)){const s=await login(k);console.log(k,s.uid);}
