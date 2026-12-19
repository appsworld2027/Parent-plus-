import {login,rpc,get,URL as BASE,KEY} from './lib.mjs';
import {rec,brief,evid} from './rec.mjs';
import fs from 'fs';
const st=JSON.parse(fs.readFileSync(new URL('./state.json',import.meta.url)));
const oa=await login('ownerA'), pa=await login('parentA'), pb=await login('parentB');
const S=JSON.stringify,A=st.acadA,B=st.acadB,BK='parentplus-class-media';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const up=async(path,bytes,ct,token)=>{const r=await fetch(`${BASE}/storage/v1/object/${BK}/${path}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+(token||KEY),'content-type':ct,'x-upsert':'false'},body:bytes});const t=await r.text();return {status:r.status,body:t.slice(0,160)};};
const prep=(id,mime,size,kind='photo',subs=[st.stuA1])=>rpc('prepare_class_media',{target_academy:A,target_session:st.sessA,target_media:id,subjects:subs,media_kind:kind,mime,size_bytes:size},oa.token);
const svg=await prep(crypto.randomUUID(),'image/svg+xml',200), big=await prep(crypto.randomUUID(),'image/png',6*1024*1024), mism=await prep(crypto.randomUUID(),'image/png',100,'video'), html=await prep(crypto.randomUUID(),'text/html',100), noc=await prep(crypto.randomUUID(),'image/png',100,'photo',[st.stuA2]), zero=await prep(crypto.randomUUID(),'image/png',0);
const refused=r=>r.status>=400;
rec({id:'ADV-47.1',plan:'ADV-47',persona:'owner A',surface:'prepare_class_media type/size/consent rules',expected:'SVG, text/html, 6 MB photo, kind/mime mismatch, 0 bytes, and child without consent are all refused with a plain message',steps:'Call prepare_class_media 6 times with hostile type/size/subject',actual:Object.entries({svg,big,mism,html,noc,zero}).map(([k,r])=>k+':'+r.status+' '+(r.body?.message||'')).join(' | '),status:[svg,big,mism,html,noc,zero].every(refused)?'PASS':'FAIL',evidence:evid('adv47_prepare',Object.fromEntries(Object.entries({svg,big,mism,html,noc,zero}).map(([k,r])=>[k,brief(r)]))),sev:'S2'});
// bytes mismatch: declare png, upload html
const htmlBytes=Buffer.from('<html><script>alert(1)</script>'.padEnd(png.length,' '));
const m1=crypto.randomUUID();const p1=await prep(m1,'image/png',htmlBytes.length);
const u1=await up(p1.body,htmlBytes,'text/html',oa.token);
const f1=await rpc('finish_class_media',{target_academy:A,target_media:m1},oa.token);
const cm=await get('class_media?select=state,content_type&id=eq.'+m1,oa.token);
let served=null;if(u1.status<300){const s=await fetch(`${BASE}/storage/v1/object/sign/${BK}/${p1.body}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+oa.token,'content-type':'application/json'},body:JSON.stringify({expiresIn:60})}).then(r=>r.json());if(s.signedURL){const r=await fetch(BASE+'/storage/v1'+s.signedURL);served={status:r.status,ct:r.headers.get('content-type'),nosniff:r.headers.get('x-content-type-options'),cd:r.headers.get('content-disposition')};}}
rec({id:'ADV-47.2',plan:'ADV-47',persona:'owner A',surface:'HTML bytes uploaded to a prepared PNG path',expected:'Upload with content-type text/html refused, or finish_class_media refuses non-image bytes; never served as text/html',steps:'Prepare png media, upload HTML+script bytes with Content-Type text/html, call finish, read state, fetch signed URL headers',actual:`upload ${u1.status} ${u1.body}; finish ${brief(f1)}; class_media ${S(cm.body)}; served ${S(served)}`,status:(u1.status>=400||f1.status>=400||(served&&!/text\/html/i.test(served.ct||'')))?(u1.status>=400||f1.status>=400?'PASS':'PASS'):'FAIL',reason:'',evidence:evid('adv47_html',{u1,f1:brief(f1),cm:cm.body,served}),sev:'S2'});
const m3=crypto.randomUUID();const p3=await prep(m3,'image/png',png.length);
const u3=await up(p3.body,png,'image/svg+xml',oa.token);
rec({id:'ADV-47.3',plan:'ADV-47',persona:'owner A',surface:'Valid png bytes uploaded with Content-Type image/svg+xml',expected:'Content-Type outside the allowed raster list is refused (or stored as declared by the server, never svg)',steps:'Prepare png media; upload png bytes with Content-Type image/svg+xml',actual:`upload ${u3.status} ${u3.body}`,status:u3.status>=400?'PASS':'FAIL',evidence:'',sev:'S3'});
// path attacks
const u4=await up(`${B}/${st.sessA}/${crypto.randomUUID()}.png`,png,'image/png',oa.token);
const u5=await up(`${A}/${st.sessA}/evil-${Date.now()}.html`,Buffer.from('<script>1</script>'),'text/html',oa.token);
const u5b=await up(`${A}/${st.sessA}/unprepared-${Date.now()}.png`,png,'image/png',oa.token);
const u6=await up(`${A}/${st.sessA}/../../${B}/trav.png`,png,'image/png',oa.token);
const u7=await up(`${A}/${st.sessA}/${crypto.randomUUID()}.png`,png,'image/png',pa.token);
const u8=await up(`${A}/${st.sessA}/${crypto.randomUUID()}.png`,png,'image/png',null);
rec({id:'ADV-47.4',plan:'ADV-47',persona:'owner A / parent A / anon',surface:'Storage path writes (cross-academy, unprepared, traversal, parent, anon)',expected:'Write to academy B path, to .html name, to a path with no prepared media row, via ../ traversal, as parent and as anon are all denied',steps:'POST storage objects: A->B path, A html name, A unprepared png, traversal, parent A, anon',actual:`A->B ${u4.status}; html name ${u5.status}; unprepared png ${u5b.status}; traversal ${u6.status}; parent ${u7.status}; anon ${u8.status}`,status:[u4,u6,u7,u8].every(r=>r.status>=400)&&u5.status>=400&&u5b.status>=400?'PASS':'FAIL',reason:'',evidence:evid('adv47_paths',{u4,u5,u5b,u6,u7,u8}),sev:'S2'});
// list
const ls=await fetch(`${BASE}/storage/v1/object/list/${BK}`,{method:'POST',headers:{apikey:KEY,authorization:'Bearer '+pb.token,'content-type':'application/json'},body:JSON.stringify({prefix:A,limit:10})}).then(r=>r.json());
rec({id:'ADV-47.5',plan:'ADV-47',persona:'parent B',surface:'Storage list on academy A prefix',expected:'Other-family parent lists nothing in academy A media folder',steps:'POST storage list with prefix = academy A as parent B',actual:S(ls).slice(0,200),status:(Array.isArray(ls)&&ls.length===0)||ls.error||ls.message?'PASS':'FAIL',evidence:'',sev:'S1'});
// size over DB limit via upload of >5MB to a prepared small media
const m9=crypto.randomUUID();const p9=await prep(m9,'image/png',png.length);
const bigBytes=Buffer.alloc(6*1024*1024,1);bigBytes.set(png,0);
const u9=await up(p9.body,bigBytes,'image/png',oa.token);
const f9=await rpc('finish_class_media',{target_academy:A,target_media:m9},oa.token);
rec({id:'ADV-47.6',plan:'ADV-47',persona:'owner A',surface:'6 MB upload against a media row prepared for 70 bytes',expected:'Oversized upload refused, or finish_class_media refuses because stored size differs from declared size',steps:'Prepare 70-byte png, upload 6 MB of bytes, finish',actual:`upload ${u9.status} ${u9.body}; finish ${brief(f9)}`,status:(u9.status>=400||f9.status>=400)?'PASS':'FAIL',evidence:evid('adv47_size',{u9,f9:brief(f9)}),sev:'S3'});
