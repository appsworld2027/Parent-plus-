import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const page=S.coach.page; const tc=await A.tok(page,S,'coach'); const p2=S.coach2.page, t2=await A.tok(p2,S,'coach2'); const pp=S.parent.page, tp=await A.tok(pp,S,'parent');
 log('tokens '+!!tc+' '+!!t2+' '+!!tp);
 const bat=JSON.parse((await A.get(page,tc,'batches?select=id,name').then(x=>x.slice(4))));  const acad=JSON.parse((await A.get(page,tc,'class_sessions?select=academy_id&limit=1')).slice(4))[0].academy_id; const sunr=bat.find(b=>/Sunrise/.test(b.name)).id, sat=bat.find(b=>/Saturday/.test(b.name)).id;
 S.ids={acad,sunr,sat}; log('ids '+JSON.stringify(S.ids));
 const sid=crypto.randomUUID(); const body=(room,t='2027-02-02T11:30:00+00:00',id=crypto.randomUUID())=>({target_academy:acad,target_session:id,target_batch:sat,begins_at:t,finishes_at:new Date(Date.parse(t)+3600e3).toISOString(),class_room:room,class_status:'scheduled'});
 log('GET save_class_session signature probe (owner, valid) ...');
 const o=await A.call(page,tc,'save_class_session',body('Studio B')); log('owner ok: '+o);
 log('owner script room: '+await A.call(page,tc,'save_class_session',body('<script>alert(1)</script>','2027-02-03T11:30:00+00:00')));
 log('owner sql room: '+await A.call(page,tc,'save_class_session',body("' OR 1=1 --",'2027-02-04T11:30:00+00:00')));
 log('owner 5000 room: '+await A.call(page,tc,'save_class_session',body('r'.repeat(5000),'2027-02-05T11:30:00+00:00')));
 log('owner 101 room: '+await A.call(page,tc,'save_class_session',body('r'.repeat(101),'2027-02-06T11:30:00+00:00')));
 log('coach2 (other academy) into my batch/academy: '+await A.call(p2,t2,'save_class_session',body('x','2027-02-07T11:30:00+00:00')));
 log('parent: '+await A.call(pp,tp,'save_class_session',body('x','2027-02-08T11:30:00+00:00')));
 log('anon: '+await A.call(page,tc,'save_class_session',body('x','2027-02-09T11:30:00+00:00'),true));
 log('coach2 reads my sessions: '+(await A.get(p2,t2,'class_sessions?select=id&batch_id=eq.'+sat)).slice(0,60));
 log('parent reads sessions (own child batch): '+(await A.get(pp,tp,'class_sessions?select=id,starts_at&batch_id=eq.'+sunr)).slice(0,120));
 log('parent direct insert: '+await pp.evaluate(async([b,k,a,acad,bt])=>{const r=await fetch(b+'/rest/v1/class_sessions',{method:'POST',headers:{apikey:k,Authorization:a,'Content-Type':'application/json'},body:JSON.stringify({academy_id:acad,batch_id:bt,starts_at:'2027-02-10T11:30:00Z',ends_at:'2027-02-10T12:30:00Z'})});return r.status+' '+(await r.text()).slice(0,100)},[tp.base,tp.key,tp.auth,acad,sat]));
 // concurrency: same batch+start twice at once
 const t='2027-02-11T11:30:00+00:00'; S.ids=S.ids;const [a,b]=await Promise.all([A.call(page,tc,'save_class_session',body('Studio B',t)),A.call(page,tc,'save_class_session',body('Studio B',t))]); log('same batch+start twice (different ids), parallel: '+a+' || '+b);
 log('count at that start: '+(await A.get(page,tc,'class_sessions?select=id&batch_id=eq.'+sat+'&starts_at=eq.'+encodeURIComponent(t))));
}
