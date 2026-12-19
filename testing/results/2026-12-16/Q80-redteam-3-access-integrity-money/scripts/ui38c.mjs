import {load,save,rpc} from './lib.mjs';
const s=load();const m=await rpc('get_my_coach_page',{},s.flagCoach.token);console.log(m.body.status,m.body.token&&m.body.token.length);s.flagCoach.pageToken=m.body.token;save(s);
