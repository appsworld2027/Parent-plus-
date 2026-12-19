import {load,rpc,http,rec,short,URL_} from './lib.mjs';
const s=load();const A=s.ownera;
const path='dd3fce84-8540-4d69-8e64-bd03d94fcef9/x.jpg';
const sg=await http('/storage/v1/object/sign/coach-photos/'+path,{body:{expiresIn:3600}});console.log('anon sign',sg.status,short(sg.body,100));
const url=sg.body.signedURL?URL_+'/storage/v1'+sg.body.signedURL:null;
if(url){const got=await fetch(url);const bb=Buffer.from(await got.arrayBuffer());const has=bb.includes('QA110GPSMARKER');console.log(got.status,bb.length,has);
rec('QA-DEF-6327',got.status===200&&has?'STILL FAILS':(got.status===200?'FIXED ON THIS BUILD':'BLOCKED'),`EXIF-bearing JPEG uploaded straight to coach-photos (upload 200), set_coach_page_photo 200, published; guest (anon key) requests a signed URL for the published photo: HTTP ${sg.status}; fetching it: HTTP ${got.status}, ${bb.length} bytes, EXIF marker present=${has}. Bucket is private, but the stored bytes keep the metadata`,{surface:'coach-photos storage'});}
else rec('QA-DEF-6327','BLOCKED','anon could not sign: '+short(sg.body,100));
