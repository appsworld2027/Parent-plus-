import {load,save,rpc,http,get,T,P,short,denied,URL_,KEY} from './lib.mjs';
import crypto from 'node:crypto';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA;
const up=async(path,token,mime='audio/webm')=>{const r=await fetch(URL_+'/storage/v1/object/voice-notes/'+path,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+token,'content-type':mime},body:Buffer.from('QA79 fictional audio bytes '+crypto.randomUUID())});return {status:r.status,body:await r.text()}};
const dl=async(path,token)=>{const r=await fetch(URL_+'/storage/v1/object/authenticated/voice-notes/'+path,{headers:{apikey:KEY,authorization:'Bearer '+token}});return {status:r.status,len:(await r.arrayBuffer()).byteLength}};
const note=(await rpc('create_voice_note',{target_academy:A.academy,target_batch:A.batch,target_session:null,seconds:10,note_mime:'audio/webm'},A.token)).body;
const path=A.academy+'/'+note+'.audio';
s.ownerA.voiceNote=note;s.ownerA.voicePath=path;save(s);
await T('Q79-ADV35-01','ADV-35','coach A','Storage','Coach uploads own voice note blob (setup precondition); coach B and parent cannot read or overwrite it','upload as A; download as B / parent; overwrite as B',async()=>{
 const u=await up(path,A.token);const dB=await dl(path,B.token);const dP=await dl(path,pA.token);const oB=await up(path,B.token);const dA=await dl(path,A.token);
 return P(u.status===200&&dA.len>0&&dB.status>=400&&dP.status>=400&&oB.status>=400,`upload ${u.status}; A reads ${dA.status}/${dA.len}B; B read ${dB.status}; parent read ${dP.status}; B overwrite ${oB.status}`,'cross-role access to audio','S1');});
await T('Q79-ADV35-02','ADV-35','coach B','Edge voice-draft','Coach B cannot run voice-draft (typed text) on coach A note: 403','POST voice-draft {note,text} as coach B',async()=>{
 const x=await http('/functions/v1/voice-draft',{body:{note,text:'Fictional child did well'},token:B.token});const y=await http('/functions/v1/voice-draft',{body:{note,text:'Fictional child did well'},token:pA.token});
 return P(x.status===403&&y.status===403,`coach B ${x.status}; parent ${y.status}`,'foreign voice note processed','S1');});
const d=await rpc('discard_voice_note',{target_note:note},A.token);console.log('discard',d.status);
const q=async()=>{return 0};
await T('Q79-ADV35-03','ADV-35','coach A','Voice delete','After discard and a retention sweep the audio blob is gone (storage.objects) and the deletion queue row cleared; UI claim (24 h / deleted) true','discard_voice_note; POST voice-retention; SQL read storage.objects + voice_object_deletions',async()=>{
 const sweep=await http('/functions/v1/voice-retention',{body:{}});await new Promise(r=>setTimeout(r,3000));
 const dA=await dl(path,A.token);
 return {status:'PENDING',actual:`discard ${d.status}; sweep ${sweep.status} ${short(sweep.body,80)}; owner re-download after sweep ${dA.status}/${dA.len}B`,evidence:'scripts/adv35.mjs + SQL'};});
