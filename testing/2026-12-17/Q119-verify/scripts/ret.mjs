import {rpc,load,save,short} from './lib.mjs';
const s=load();const C=s.coach;
const r=await rpc('create_academy',{academy_name:'QA-Q119 Academy',owner_name:'QA Q119 Coach'},C.token);console.log(r.status,short(r.body));
if(r.status===200){C.academy=typeof r.body==='string'?r.body:(r.body?.id??r.body);save(s);}
