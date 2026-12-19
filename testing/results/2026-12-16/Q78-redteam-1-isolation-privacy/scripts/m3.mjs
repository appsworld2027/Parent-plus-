import {login,rpc,get,URL as BASE,KEY} from './lib.mjs';
import {rec,brief,evid} from './rec.mjs';
import fs from 'fs';
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'),pa=await login('parentA');
const S=JSON.stringify,A=st.acadA,BK='parentplus-class-media';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const html=Buffer.from('<html><script>alert(1)</script>'.padEnd(png.length,' '));
const id=crypto.randomUUID();
const pr=await rpc('prepare_class_media',{target_academy:A,target_session:st.sessA,target_media:id,subjects:[st.stuA1],media_kind:'photo',mime:'image/png',size_bytes:html.length},oa.token);
const r=await fetch(`${BASE}/storage/v1/object/${BK}/${pr.body}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+oa.token,'content-type':'image/png'},body:html});
const fin=await rpc('finish_class_media',{target_academy:A,target_media:id},oa.token);
const cm=await get('class_media?select=state&id=eq.'+id,oa.token);
// try to hand to parent
const so=await rpc('save_observation',{target_academy:A,target_observation:crypto.randomUUID(),expected_revision:0,target_batch:st.batchA,target_session:st.sessA,audience_kind:'student',recipient_ids:[st.stuA1],note_text:'QAPUBLISHED Q78 spoof media note',desired_status:'recorded'},oa.token);
const q=await rpc('queue_parent_feedback',{target_academy:A,target_observation:so.body.id,expected_revision:so.body.revision,target_request:crypto.randomUUID(),selected_students:[st.stuA1],selected_media:[id]},oa.token);
let served=null;if(fin.status<300){const s=await fetch(`${BASE}/storage/v1/object/sign/${BK}/${pr.body}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+pa.token,'content-type':'application/json'},body:JSON.stringify({expiresIn:60})}).then(r=>r.json());if(s.signedURL){const x=await fetch(BASE+'/storage/v1'+s.signedURL);served={status:x.status,ct:x.headers.get('content-type'),nosniff:x.headers.get('x-content-type-options')};}}
rec({id:'ADV-47.7',plan:'ADV-47',persona:'owner A / parent A',surface:'HTML+script bytes uploaded as image/png (magic-byte mismatch)',expected:'Server rejects bytes that are not an image (finish refuses) OR it is stored but served with image/png and nosniff so no script runs; in no case handed to a family as a ready photo',steps:'Prepare png media, upload HTML/script bytes with Content-Type image/png, finish, read state, try to attach to feedback, fetch as family',actual:`upload ${r.status}; finish ${brief(fin)}; state ${S(cm.body)}; queue ${brief(q)}; served ${S(served)}`,status:(fin.status>=400||(served&&/image\/png/.test(served.ct||'')&&served.nosniff))?'PASS':(fin.status<300&&q.status<300?'FAIL':'PASS'),reason:'',evidence:evid('adv47_magic',{r:r.status,fin:brief(fin),cm:cm.body,q:brief(q),served}),sev:'S2'});
