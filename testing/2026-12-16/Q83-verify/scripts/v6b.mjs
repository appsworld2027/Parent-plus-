import {load,rpc,get,out} from './lib.mjs';
const s=load();const PA=s.parentA;
let r=await rpc('get_parent_media_permissions',{},PA.token);out('perms',r.status,r.body);
const l=await get('parent_student_links?select=*',PA.token);out('links',l.status,l.body);
