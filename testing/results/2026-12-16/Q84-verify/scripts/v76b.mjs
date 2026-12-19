import {http,short} from './lib.mjs';
const r=await http('/rest/v1/rpc/public_coach_page_v2',{body:{p_ref:'qa76-art-studio'}});console.log('anon rpc',r.status,short(r.body,260));
const bad=await http('/rest/v1/rpc/public_coach_page_v2',{body:{p_ref:"x' or 1=1--"}});console.log('sqlish',bad.status,short(bad.body,60));
for(const t of ['coach_pages','coach_page_snapshots','visitor_requests','coach_faq','provider_profiles','coach_persona','students']){const x=await http('/rest/v1/'+t+'?select=*&limit=1',{method:'GET'});console.log(t,x.status,short(x.body,50));}
for(const f of ['get_my_coach_page','publish_coach_page','unpublish_coach_page','get_my_coach_faq']){const x=await http('/rest/v1/rpc/'+f,{body:{}});console.log(f,x.status);}
const l=await fetch('https://zcgcnycnanqkbdlwojln.supabase.co/storage/v1/object/list/coach-photos',{method:'POST',headers:{apikey:'sb_publishable_d0oW2BYcoiVac4-HOe4otQ_xpkLubU5','content-type':'application/json'},body:JSON.stringify({prefix:'',limit:5})});console.log('bucket list',l.status,(await l.text()).slice(0,80));
