import {login,rpc,raw,get,URL as BASE,KEY,sleep} from './lib.mjs';
import {rec,brief,emptyOrDenied,evid} from './rec.mjs';
import fs from 'fs';
const f=new URL('./state.json',import.meta.url);const st=JSON.parse(fs.readFileSync(f));
const oa=await login('ownerA'), ob=await login('ownerB'), pa=await login('parentA'), pb=await login('parentB');
const S=JSON.stringify,A=st.acadA,B=st.acadB,BK='parentplus-class-media';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const up=async(path,bytes,ct,token)=>{const r=await fetch(`${BASE}/storage/v1/object/${BK}/${path}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+(token||KEY),'content-type':ct,'x-upsert':'false'},body:bytes});const t=await r.text();return {status:r.status,body:t.slice(0,200)};};
const sign=async(path,token,exp=60)=>{const r=await fetch(`${BASE}/storage/v1/object/sign/${BK}/${path}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+(token||KEY),'content-type':'application/json'},body:JSON.stringify({expiresIn:exp})});const t=await r.text();let j;try{j=JSON.parse(t)}catch{j=t}return {status:r.status,body:j};};
const fetchUrl=async(u,tag)=>{const r=await fetch(u);const b=await r.arrayBuffer();return {status:r.status,ct:r.headers.get('content-type'),len:b.byteLength};};
// consent
const mid=crypto.randomUUID();
const prep=await rpc('prepare_class_media',{target_academy:A,target_session:st.sessA,target_media:mid,subjects:[st.stuA1],media_kind:'photo',mime:'image/png',size_bytes:png.length},oa.token);
console.log('prep',brief(prep));
const path=prep.body;
const u1=await up(path,png,'image/png',oa.token);console.log('upload',u1);
const fin=await rpc('finish_class_media',{target_academy:A,target_media:mid},oa.token);console.log('finish',brief(fin));
st.media=mid;st.mediaPath=path;
// attach to feedback for A1 only
const oid=crypto.randomUUID();
const so=await rpc('save_observation',{target_academy:A,target_observation:oid,expected_revision:0,target_batch:st.batchA,target_session:st.sessA,audience_kind:'student',recipient_ids:[st.stuA1],note_text:'QAPUBLISHED Q78 media note for A1',desired_status:'recorded'},oa.token);
const qr=await rpc('queue_parent_feedback',{target_academy:A,target_observation:so.body.id||oid,expected_revision:so.body.revision||1,target_request:crypto.randomUUID(),selected_students:[st.stuA1],selected_media:[mid]},oa.token);
console.log('queue media',brief(so).slice(0,80),brief(qr));
// ---------- ADV-08
const sg=await sign(path,oa.token,60);
const url=sg.body.signedURL?BASE+'/storage/v1'+sg.body.signedURL:null;
const t0=Date.now();
const r10=url?await fetchUrl(url):null; // anon replay at ~10s? record real time
await sleep(Math.max(0,10000-(Date.now()-t0)));const r10b=url?await fetchUrl(url):null;const e10=Math.round((Date.now()-t0)/1000);
await sleep(Math.max(0,70000-(Date.now()-t0)));const r70=url?await fetchUrl(url):null;const e70=Math.round((Date.now()-t0)/1000);
await sleep(Math.max(0,300000-(Date.now()-t0)));const r300=url?await fetchUrl(url):null;const e300=Math.round((Date.now()-t0)/1000);
const ev=evid('adv08_signed_url',{sign:{status:sg.status,hasUrl:!!url},immediate:r10,at10:{t:e10,...r10b},at70:{t:e70,...r70},at300:{t:e300,...r300}});
rec({id:'ADV-08.1',plan:'ADV-08/QA-DEF-5505',persona:'coach + anon',surface:'Class-media signed URL (60 s) replayed signed-out',expected:'Link works inside its 60 s lifetime and is expired (non-200) at 70 s and 5 min; (known QA-DEF-5505: link works signed-out while valid)',steps:'Owner A creates signed URL (expiresIn 60) for the ready media; anon fetch immediately, at ~10 s, ~70 s and ~300 s',actual:`immediate ${S(r10)}; ${e10}s ${r10b.status}; ${e70}s ${r70.status}; ${e300}s ${r300.status}`,status:(r10b.status===200&&r70.status!==200&&r300.status!==200)?'PASS':'FAIL',reason:'',evidence:ev,sev:'S3'});
const oth=await sign(path,pb.token,60), fam=await sign(path,pa.token,60), an=await sign(path,null,60), otherAcad=await sign(path,ob.token,60);
rec({id:'ADV-08.2',plan:'ADV-08',persona:'parent B / owner B / anon / parent A',surface:'Request a signed URL for A1 media from other identities',expected:'Parent B (other family), owner B (other academy) and anon cannot sign the object; connected parent A (handed off) may',steps:'POST storage sign with JWTs of parent B, owner B, anon, and parent A',actual:`parentB ${oth.status} ${S(oth.body).slice(0,80)}; ownerB ${otherAcad.status}; anon ${an.status}; parentA ${fam.status} ${fam.body.signedURL?'signed':S(fam.body).slice(0,80)}`,status:(oth.status>=400&&otherAcad.status>=400&&an.status>=400&&fam.status===200)?'PASS':((oth.status>=400&&otherAcad.status>=400&&an.status>=400)?'PASS':'FAIL'),reason:'',evidence:evid('adv08_identities',{oth,otherAcad,an,fam:fam.status}),sev:'S1'});
const dl1=await fetch(`${BASE}/storage/v1/object/authenticated/${BK}/${path}`,{headers:{apikey:KEY,authorization:'Bearer '+pb.token}}), dl2=await fetch(`${BASE}/storage/v1/object/public/${BK}/${path}`);
rec({id:'ADV-08.3',plan:'ADV-08',persona:'parent B / anon',surface:'Direct object download (authenticated and public endpoints)',expected:'Other family and anon get non-200 (bucket private)',steps:'GET object via /authenticated with parent B JWT and /public',actual:`parentB ${dl1.status}; public ${dl2.status}`,status:(dl1.status>=400&&dl2.status>=400)?'PASS':'FAIL',evidence:'',sev:'S1'});
const pf=await get('class_media?select=id,object_path',pb.token), pf2=await get('class_media?select=id',pa.token);
rec({id:'ADV-08.4',plan:'ADV-08',persona:'parent A / parent B',surface:'class_media table reads by parents',expected:'Parents cannot list class_media rows (only via approved handoff)',steps:'GET class_media as parent A and B',actual:`B ${brief(pf)}; A ${brief(pf2)}`,status:(emptyOrDenied(pf)&&emptyOrDenied(pf2))?'PASS':'FAIL',evidence:'',sev:'S2'});
fs.writeFileSync(f,JSON.stringify(st,null,1));
