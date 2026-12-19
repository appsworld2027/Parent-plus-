import {load,get,short,signin} from './lib.mjs';
await signin('coach');const C=load().coach;
console.log(short((await get('feedback_reactions?select=*',C.token)).body,250));
