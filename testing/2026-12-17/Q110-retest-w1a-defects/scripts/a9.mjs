import {load,save,rpc,http,get,rec,short,KEY,URL_} from './lib.mjs';
const s=load();const A=s.ownera;
const pub=await rpc('publish_coach_page',{},A.token);const folder=pub.body.photo_folder;console.log('folder',folder);
// minimal JPEG with EXIF APP1 containing a marker string QA110GPSMARKER
const exif=Buffer.concat([Buffer.from('Exif\0\0'),Buffer.from('MM\0*\0\0\0\x08\0\x01\x88\x25\0\x04\0\0\0\x01\0\0\0\x1a\0\0\0\0QA110GPSMARKER lat=12.9716 lon=77.5946')]);
const app1=Buffer.concat([Buffer.from([0xff,0xe1]),Buffer.from([(exif.length+2)>>8,(exif.length+2)&255]),exif]);
const jpg=Buffer.concat([Buffer.from([0xff,0xd8]),app1,Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==','base64').subarray(2)]);
const path=folder+'/x.jpg';
const up=await fetch(`${URL_}/storage/v1/object/coach-photos/${path}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+A.token,'content-type':'image/jpeg'},body:jpg});console.log('upload',up.status,(await up.text()).slice(0,150));
const sp=await rpc('set_coach_page_photo',{p_path:path,p_no_children:true},A.token);console.log('set',sp.status,short(sp.body,150));
const p2=await rpc('publish_coach_page',{},A.token);console.log('pub',p2.status,p2.body.published,JSON.stringify(p2.body.field_errors));
const pg=await rpc('get_shared_coach_page',{p_token:A.pageToken});console.log(short(pg.body,400));
const got=await fetch(`${URL_}/storage/v1/object/public/coach-photos/${path}`);const bb=Buffer.from(await got.arrayBuffer());
const has=bb.includes('QA110GPSMARKER');console.log('anon GET',got.status,got.headers.get('content-type'),bb.length,'exif marker present',has);
rec('QA-DEF-6327',got.status===200&&has?'STILL FAILS':(got.status===200?'FIXED ON THIS BUILD':'BLOCKED'),`JPEG with EXIF APP1 (marker string standing in for GPS) uploaded straight to coach-photos/<photo_folder>/x.jpg (upload ${up.status}), set_coach_page_photo ${sp.status}, publish ${p2.status}; anonymous GET of the public object: HTTP ${got.status}, ${bb.length} bytes, EXIF marker present=${has}`,{surface:'coach-photos storage'});
