import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const r=(await rpc('get_my_coach_page',{},j)).body;console.log(r.status,'eligible',JSON.stringify(r.eligible),'published',JSON.stringify(r.published).slice(0,100));
const p=await rpc('publish_coach_page',{},j);console.log(JSON.stringify(p.body.status),JSON.stringify(p.body.eligible),p.body.token?'token':'');
