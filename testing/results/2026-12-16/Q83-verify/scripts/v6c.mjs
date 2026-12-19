import {load,save,rpc,get,out,http} from './lib.mjs';
const s=load();const PA=s.parentA,A=s.ownerA;
let r=await rpc('parent_media_permission',{target_link:'ada28361-5319-4acc-a95b-9324ea880856',photos:true,videos:false,sharing:true},PA.token);out('perm',r.status,r.body);
r=await rpc('record_coach_media_consent',{target_academy:A.academy,target_student:A.student,guardian_name:'QA Guardian',evidence_note:'QA Q83 fictional consent',allow_photos:true,allow_videos:false,allow_parent_sharing:true},A.token);out('consent',r.status,r.body);
