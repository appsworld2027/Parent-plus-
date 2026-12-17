import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const p=await rpc('publish_coach_page',{},j);console.log(short(p.body).replace(/"v2":\{.*?\}\],/,'').slice(0,900));
