import {load,rpc,short,signin} from './lib.mjs';
await signin('coach');const C=load().coach;
console.log(short((await rpc('get_coach_feedback_reactions',{since:'2026-12-01T00:00:00Z'},C.token)).body,250));
