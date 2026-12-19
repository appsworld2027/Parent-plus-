import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Staff and roles'); await settle(page);
const ID='staff-roles-V4-S-40';
const net=[]; page.on('response',async r=>{if(r.url().includes('/rpc/')){let b='';try{b=(await r.text()).slice(0,200)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,70)+' '+b)}});
const sec=async()=>((await texts(page)).match(/Assistants \|.*?Or invite by link/)||[''])[0];
console.log('INITIAL',await sec());
if(!/qa-q25-0406-assistant/i.test(await sec())){
await page.getByText('Q25 Clay Saturday',{exact:true}).nth(1).click(); await page.waitForTimeout(300);
await page.getByLabel('Assistant email').fill('qa-q25-0406-assistant@example.test'); await page.getByLabel('Access days').fill('90');
const b=page.getByRole('button',{name:'Add assistant'}); await b.click(); await b.click({timeout:700}).catch(()=>console.log('2nd tap blocked'));
for(let i=0;i<12;i++){await page.waitForTimeout(1000); if(/assistant@/i.test(await sec())) break;}
}
console.log('AFTER',await sec()); await shot(page,ID,'07-assistant-added');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log.console)); await browser.close();
