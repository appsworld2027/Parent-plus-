import {signin,rpc,short} from './q.mjs';
const j=(await signin('qa-q94-small@example.test')).token;
const r=(await rpc('get_my_coach_page',{},j)).body;console.log(r.status,r.unpublished_changes,Object.keys(r));
