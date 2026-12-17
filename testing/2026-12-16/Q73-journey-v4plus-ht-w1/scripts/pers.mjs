import {signin,get} from './q.mjs';
const c=await signin('qa-q73-coach@example.test');const r=(await get('coach_persona?select=display_name,avatar,theme_key,coach_type,language,prefs',c.token)).body[0];
console.log(JSON.stringify(r));
