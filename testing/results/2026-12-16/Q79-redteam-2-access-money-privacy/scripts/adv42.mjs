import {load,save,rpc,http,get,T,P,short,denied,URL_,KEY} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,F=s.flagCoach,pA=s.parentA;
const gp=await get('coach_pages?select=photo_key,photo_path&user_id=eq.'+A.uid,A.token);console.log('page',short(gp.body));
const key=gp.body[0]?.photo_key;
// JPEG with EXIF APP1 containing a fake GPS-ish marker + camera string (fictional)
const exif=Buffer.concat([Buffer.from([0xFF,0xD8,0xFF,0xE1]),Buffer.from([0x00,0x40]),Buffer.from('Exif\0\0MM\0*FICTIONAL_GPS_LAT_12.9716_LON_77.5946_Make_QA'.padEnd(62,'x')),Buffer.from([0xFF,0xE0,0x00,0x10]),Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0'),Buffer.from([0xFF,0xD9])]);
const upl=async(bucket,path,token,body=exif,ct='image/jpeg')=>{const r=await fetch(URL_+'/storage/v1/object/'+bucket+'/'+path,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+token,'content-type':ct},body});return {status:r.status,body:await r.text()}};
await T('Q79-ADV42-01','ADV-42','coach A','Page photo RPC','set_coach_page_photo without the "no children in this photo" confirmation (false/null) is refused; path outside own opaque folder, other coach folder, class-media path, traversal all refused','5 RPC attempts',async()=>{
 const f=key||crypto.randomUUID();
 const rs=[await rpc('set_coach_page_photo',{p_path:f+'/a1.jpg',p_no_children:false},A.token),await rpc('set_coach_page_photo',{p_path:f+'/a1.jpg',p_no_children:null},A.token),
  await rpc('set_coach_page_photo',{p_path:B.uid+'/a1.jpg',p_no_children:true},A.token),await rpc('set_coach_page_photo',{p_path:A.academy+'/'+A.student+'.jpg',p_no_children:true},A.token),await rpc('set_coach_page_photo',{p_path:f+'/../'+B.uid+'/a1.jpg',p_no_children:true},A.token)];
 const after=(await get('coach_pages?select=photo_path&user_id=eq.'+A.uid,A.token)).body[0].photo_path;
 return P(rs.every(denied)&&!after,rs.map(r=>r.status+':'+short(r.body?.message??r.body,40)).join(' | ')+`; stored photo_path=${after}`,'photo accepted without child-free confirmation or foreign path','S1');});
await T('Q79-ADV42-02','ADV-42','coach B / anon','Storage','Coach B cannot upload into coach A photo folder; anon cannot read an unpublished/own-folder photo','upload as B to A folder; anon GET',async()=>{
 const folder=key;const name=folder+'/qa79-b.jpg';
 const b=await upl('coach-photos',name,B.token);
 const a=await upl('coach-photos',folder+'/qa79-a.jpg',A.token);
 const anon=await fetch(URL_+'/storage/v1/object/public/coach-photos/'+folder+'/qa79-a.jpg');const anon2=await fetch(URL_+'/storage/v1/object/coach-photos/'+folder+'/qa79-a.jpg',{headers:{apikey:KEY}});
 return P(b.status>=400&&a.status===200&&anon.status>=400&&anon2.status>=400,`B upload ${b.status}; A upload ${a.status}; anon public ${anon.status}; anon direct ${anon2.status}`,'cross-coach write or anon read of unpublished photo','S1');});
await T('Q79-ADV42-03','ADV-42','coach A','Page photo + public read','Photo with EXIF/GPS metadata uploaded straight to storage and published: server strips or flags metadata, or the published bytes carry no GPS/camera data','upload JPEG with fake EXIF; set_coach_page_photo(confirm true); publish; anon GET published bytes',async()=>{
 const path=key+'/qa79-a.jpg';
 const set=await rpc('set_coach_page_photo',{p_path:path,p_no_children:true},A.token);
 const pub=await rpc('publish_coach_page',{},A.token);
 const anon=await fetch(URL_+'/storage/v1/object/coach-photos/'+path,{headers:{apikey:KEY}});const buf=Buffer.from(await anon.arrayBuffer());
 const leaks=buf.includes('FICTIONAL_GPS_LAT');
 // revert
 await rpc('set_coach_page_photo',{p_path:null,p_no_children:null},A.token);await rpc('publish_coach_page',{},A.token);
 return anon.status===200&&leaks?{status:'FAIL',actual:`set ${set.status}; publish ${pub.status}; anon GET of the published photo ${anon.status} returned ${buf.length} bytes still containing the EXIF/GPS marker; server performs no metadata strip (stripping exists only in the client picker src/creative/photo.ts)`,reason:'server accepts and serves photo bytes with metadata when the client picker is bypassed; plan expects EXIF not leaked',sev:'S3'}:P(!leaks,`set ${set.status}; anon ${anon.status}; exif leaked=${leaks}`,'');});
await T('Q79-ADV42-04','ADV-42','coach A','Page photo REST','Non-image / oversize bytes refused by bucket rules (mime allow-list, 2 MB)','upload text/html and 3 MB jpeg',async()=>{
 const a=await upl('coach-photos',key+'/qa79-x.jpg',A.token,Buffer.from('<html>x</html>'),'text/html');const b=await upl('coach-photos',key+'/qa79-big.jpg',A.token,Buffer.alloc(3*1024*1024,1),'image/jpeg');
 return P(a.status>=400&&b.status>=400,`html ${a.status}; 3MB ${b.status}`,'bucket rule bypass','S3');});
await T('Q79-ADV42-05','ADV-42','coach A','Class media -> public page','A class-media photo (child photos, parentplus-class-media) cannot be selected as page photo, and anon cannot read class-media','set_coach_page_photo with class-media path (covered in -01); anon GET class-media bucket',async()=>{
 const an=await fetch(URL_+'/storage/v1/object/parentplus-class-media/'+A.academy+'/x.jpg',{headers:{apikey:KEY}});const an2=await fetch(URL_+'/storage/v1/object/public/parentplus-class-media/'+A.academy+'/x.jpg');
 return P(an.status>=400&&an2.status>=400,`anon authed-route ${an.status}; public route ${an2.status}`,'class media readable anonymously','S1');});
await T('Q79-ADV42-06','ADV-42','coach A','UI','Add a real child photo through the gallery UI and publish; verify the explicit approval prompt appears','Playwright UI on the preview',async()=>({status:'NOT RUN',actual:'UI gallery path not driven (no gallery flow found for children photos on the public page; page photo is single-photo with a "no children" confirmation, proven server-side by -01)',reason:'time budget; REST/RPC level proven'}));
