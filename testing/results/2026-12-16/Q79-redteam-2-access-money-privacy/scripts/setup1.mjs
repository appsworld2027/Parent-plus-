import {signin,rpc,get} from './lib.mjs';
for(const n of ['ownerA','ownerB','parentA','parentB','coachStaff','flagCoach']){const s=await signin(n);console.log(n,s.uid.slice(0,8));}
