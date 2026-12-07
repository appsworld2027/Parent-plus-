import * as L from './lib.mjs'; import fs from 'node:fs';
const sh=JSON.parse(fs.readFileSync('/tmp/claude-0/s/934626150196/scratchpad/r3/creds/shared2.json','utf8'));
const {b,p}=await L.open(); const log=(...a)=>console.log(...a); const P='coach-plus-coach-page-';
await p.goto(L.BASE+'/',{waitUntil:'networkidle'}); await p.getByLabel('Email address',{exact:true}).fill(sh.coach.email); await p.getByLabel('Password',{exact:true}).fill(sh.coach.password); await p.getByRole('button',{name:'Sign in',exact:true}).click();
await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:90000});
const F={activity:'Activity',about:'About your classes',age:'Age group',area:'Area or city',price:'Price note'};
const BASE={activity:'q60 Art classes',about:'q60 weekend clay classes for young kids',age:'3 to 7 years',area:'Koramangala',price:'Fictional 1500 per month'};
const open=async()=>{await p.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});await p.waitForTimeout(400);await L.menu(p,'My Class Page');await p.getByLabel('Activity',{exact:true}).waitFor();await p.waitForTimeout(1500);};
await open(); log('CP text:',(await L.txt(p,700)).replace(/\n+/g,' | '));
const save=async()=>{const sb=p.getByRole('button',{name:/^(Save draft|Save changes)$/});await sb.click();await p.waitForTimeout(1200);for(let i=0;i<30&&await sb.isDisabled();i++) await p.waitForTimeout(300);await p.waitForTimeout(800);return (await p.getByTestId('coach-page-message').allInnerTexts()).join('|');};
const fill=async v=>{for(const [k,l] of Object.entries(F)) await p.getByLabel(l,{exact:true}).fill(v[k]);};
const vals=async()=>({age:await p.getByLabel('Age group',{exact:true}).inputValue(),area:await p.getByLabel('Area or city',{exact:true}).inputValue(),price:await p.getByLabel('Price note',{exact:true}).inputValue()});
// DEF-6005 unicode persistence
for(const [tag,o] of [['uni-age',{age:'३ से ७ साल'}],['uni-area',{area:'कोरमंगला'}],['uni-price',{price:'₹१५०० प्रति माह'}],['uni-all',{age:'३ से ७ साल',area:'कोरमंगला',price:'₹१५०० प्रति माह'}]]){
  await fill({...BASE,...o}); const m=await save(); log(tag,'msg=',m); await p.reload({waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await open(); log(tag,'reload',JSON.stringify(await vals())); await L.shot(p,P+'X-013',tag+'-reload'); }
await fill(BASE); log('restore',await save());
// X-019 price 121 + X-020 about 601 on verified coach
await fill({...BASE,price:'a'.repeat(121)}); log('X019 msg',await save(),'len',(await p.getByLabel('Price note',{exact:true}).inputValue()).length); await L.shot(p,P+'X-019','result');
await fill(BASE); await save();
// share / stop / reshare
await p.getByRole('button',{name:'Share page by link'}).click(); await p.waitForTimeout(4500);
const link1=(await p.getByTestId('coach-page-link').innerText()).trim(); log('shared status',await p.getByTestId('coach-page-status').innerText(),'msg',await p.getByTestId('coach-page-message').innerText());
const pub=async(link,tag,ids=[])=>{const o=await L.open();const rs=[];o.p.on('response',async r=>{if(/rpc\/get_shared_coach_page/.test(r.url())) rs.push(r.status()+' '+(await r.text().catch(()=>'')).slice(0,500));});await o.p.goto(link,{waitUntil:'networkidle'});await o.p.waitForTimeout(3500);log('PUBLIC',tag,(await L.txt(o.p,900)).replace(/\n+/g,' | '));log('  rpc',rs.join(' || ').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g,'<uuid>'));const html=await o.p.content();log('  html token',html.includes(link.split('/c/')[1]),'email',/@example/.test(html));for(const id of ids) await L.shot(o.p,P+id,tag);await o.b.close();};
await pub(link1,'01-public',['X-035','X-047']);
await p.getByRole('button',{name:'Stop sharing'}).click(); await p.waitForTimeout(3500); log('stopped msg',await p.getByTestId('coach-page-message').innerText(),'status',await p.getByTestId('coach-page-status').innerText());
await pub(link1,'02-old-link-dead',['X-048']); await pub(link1.replace(/\/c\/.{64}/,'/c/'+'a'.repeat(64)),'03-unknown',['X-048']);
await p.getByRole('button',{name:'Share page by link'}).click(); await p.waitForTimeout(4500); const link2=(await p.getByTestId('coach-page-link').innerText()).trim(); log('relink different',link1!==link2);
await pub(link1,'04-old-after-reshare',['X-055']); await pub(link2,'05-new-link',['X-055']);
await p.getByRole('button',{name:'Stop sharing'}).click(); await p.waitForTimeout(3500); log('final stop',await p.getByTestId('coach-page-status').innerText());
// X-033 load failure
await p.route(/rpc\/get_my_coach_page/,r=>r.fulfill({status:503,body:'{"message":"down"}',contentType:'application/json'}));
await p.reload({waitUntil:'networkidle'}); await p.getByRole('tab',{name:'Today',exact:true}).waitFor({timeout:60000}); await L.menu(p,'My Class Page'); await p.waitForTimeout(3000); log('X033',(await L.txt(p,500)).replace(/\n+/g,' | ')); await L.shot(p,P+'X-033','read-503');
await p.unroute(/rpc\/get_my_coach_page/);
await b.close();
