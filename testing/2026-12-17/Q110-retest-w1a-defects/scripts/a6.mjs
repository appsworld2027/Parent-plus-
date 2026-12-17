import {load,save,rpc,http,get,rec,short,sleep,KEY,URL_} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownera;const BK='parentplus-class-media';
const P=await (await import('./lib.mjs')).signin('parenta');const lk=await get('parent_coach_links?select=id&active=eq.true',P.token);console.log('links',short(lk.body));
let r=await rpc('parent_media_permission',{target_link:lk.body[0].id,photos:true,videos:false,sharing:true},P.token);console.log('parent consent',r.status,short(r.body,100));
const b=new Date(Date.now()-3600e3).toISOString(),e=new Date(Date.now()+3600e3).toISOString();const sess=crypto.randomUUID();
r=await rpc('save_class_session',{target_academy:A.academy,target_session:sess,target_batch:A.batch,begins_at:b,finishes_at:e,class_room:'Hall',class_status:'scheduled'},A.token);console.log('session',r.status,short(r.body,100));
async function media(bytes,mime,declared){const id=crypto.randomUUID();
 const pr=await rpc('prepare_class_media',{target_academy:A.academy,target_session:sess,target_media:id,subjects:[A.student],media_kind:'photo',mime:declared||mime,size_bytes:bytes.length},A.token);
 const up=await fetch(`${URL_}/storage/v1/object/${BK}/${pr.body}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+A.token,'content-type':mime},body:bytes});const ut=await up.text();
 const fin=await rpc('finish_class_media',{target_academy:A.academy,target_media:id},A.token);const cm=await get('class_media?select=state&id=eq.'+id,A.token);
 return {id,path:pr.body,prep:pr.status,up:up.status,fin:fin.status,finBody:short(fin.body,80),state:cm.body[0]?.state,upBody:ut.slice(0,80)};}
const html=Buffer.from('<html><script>alert(110)</script>'.padEnd(70,' '));
const h=await media(html,'image/png');console.log(h);
rec('QA-DEF-6322',h.state==='ready'?'STILL FAILS':'FIXED ON THIS BUILD',`HTML+script (70 bytes) declared image/png: prepare ${h.prep}, upload ${h.up} ${h.upBody}, finish_class_media ${h.fin} ${h.finBody}, class_media.state=${h.state}`,{surface:'class media RPC + storage'});
// sign + replay
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const g=await media(png,'image/png');console.log('good',g);
const sg=await http('/storage/v1/object/sign/'+BK+'/'+g.path,{body:{expiresIn:60},token:A.token});console.log('sign',sg.status);
const url=sg.body.signedURL?URL_+'/storage/v1'+sg.body.signedURL:null;
const t0=Date.now();const f=async()=>{const x=await fetch(url);const bb=await x.arrayBuffer();return {st:x.status,ct:x.headers.get('content-type'),nosniff:x.headers.get('x-content-type-options'),len:bb.byteLength};};
const r0=await f();await sleep(Math.max(0,20000-(Date.now()-t0)));const r20=await f();await sleep(Math.max(0,70000-(Date.now()-t0)));const r70=await f();
console.log(r0,r20,r70);
rec('QA-DEF-6343',r0.st===200?'STILL FAILS':'FIXED ON THIS BUILD',`signed URL (expiresIn 60) fetched with NO auth header: +0s ${JSON.stringify(r0)}; +20s ${r20.st}; +70s ${r70.st} (expired). A signed URL is a bearer link by design; signed-out replay inside the 60 s window still returns the image`,{surface:'storage signed URL',sev:'S2'});
// nosniff observation for 6322
rec('QA-DEF-6322-hdr',r0.nosniff?'FIXED ON THIS BUILD':'STILL FAILS',`signed-URL response headers: content-type ${r0.ct}, x-content-type-options ${r0.nosniff}`,{surface:'storage response header',expected:'X-Content-Type-Options: nosniff on served media (fallback mitigation for 6322)'});
s.mediaPath=g.path;save(s);
