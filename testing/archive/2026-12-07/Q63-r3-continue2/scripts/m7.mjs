import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const page=S.coach.page,tc=S.tok.coach;
 const offs=await A.get(page,tc,'makeup_offers?select=id,status,student_id'); log(offs);
 const aar=(offs.match(/"id":"([^"]+)","status":"offered"/)||[])[1]; log('complete before yes: '+await A.call(page,tc,'complete_makeup',{target_offer:aar}));
 log('reply bogus: '+await A.call(page,tc,'log_makeup_reply',{target_offer:aar,reply_in:'maybe'}));
 log('direct table write by coach: '+await page.evaluate(async([b,k,a])=>{const r=await fetch(b+'/rest/v1/makeup_offers',{method:'POST',headers:{apikey:k,Authorization:a,'Content-Type':'application/json'},body:'{"proposed_time":"x"}'});return r.status+' '+(await r.text()).slice(0,150)},[tc.base,tc.key,tc.auth]));
}
