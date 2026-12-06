import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,page,log}=await open({viewport:{width:1280,height:800}});
await signin(page,process.argv[2]);
for(const r of ['My Teaching Path','Child cards','My Class Page','Packs, terms, camps']){
 await menu(page,r); await settle(page); const sel=await page.getByRole('tab',{selected:true}).allInnerTexts().catch(()=>[]);
 console.log('1280',r,'=> tab',JSON.stringify(sel),(await texts(page)).slice(60,200));
 await shot(page,'coach-v3-menu-toast-Q25-owner-1280','row-'+r.replace(/[^a-z]+/gi,'-'));}
await menu(page,'Staff and roles'); await settle(page);
const rm=page.getByRole('button',{name:'Remove qa-q25-0406-assistant@example.test'});
if(await rm.count()){await rm.click(); await page.waitForTimeout(1500); const y=page.getByRole('button',{name:/^(Yes|Remove|Confirm)/}); if(await y.count()) {console.log('confirm:',await y.first().innerText()); await y.first().click();} await page.waitForTimeout(4000);}
console.log('STAFF',(await texts(page)).match(/Assistants \|.*?Or invite by link/)?.[0]); await shot(page,'staff-roles-V4-S-40','16-assistant-removed');
console.log(JSON.stringify(log)); await browser.close();
