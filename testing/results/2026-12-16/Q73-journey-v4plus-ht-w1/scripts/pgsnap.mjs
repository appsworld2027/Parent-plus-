import {signin,rpc,short} from './q.mjs';
const c=await signin('qa-q73-coach@example.test');const r=(await rpc('get_my_coach_page',{},c.token)).body;
console.log(JSON.stringify({status:r.status,token:(r.token||'').slice(0,6)+'..'+(r.token||'').slice(-4),tokenLen:(r.token||'').length,values:r.values,slug:r.v2?.slug,unpub:r.unpublished_changes,published_pn:r.published?.price_note}));
