import {load,T,P,short,URL_,KEY} from './lib.mjs';
const s=load();const A=s.ownerA,B=s.ownerB,pA=s.parentA;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const scan=async(token,academy)=>{const f=new FormData();f.set('academy',academy);f.set('recognizer','cloud-vision-v1');f.set('image',new Blob([png],{type:'image/png'}),'r.png');const r=await fetch(URL_+'/functions/v1/scan-roster',{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+token},body:f});return {status:r.status,body:await r.text()}};
await T('Q79-ADV46-17','ADV-46','coach B / parent / anon','Edge scan-roster','scan-roster with a valid-looking image for academy A by coach B or a parent: 403, no provider call','multipart POST academy=A with coach B / parent JWT',async()=>{
 const a=await scan(B.token,A.academy);const b=await scan(pA.token,A.academy);const c=await scan(KEY,A.academy);
 return P(a.status===403&&b.status===403&&c.status===401,`coach B ${a.status} ${short(a.body,50)}; parent ${b.status}; publishable key ${c.status}`,'foreign academy scanned','S1');});
