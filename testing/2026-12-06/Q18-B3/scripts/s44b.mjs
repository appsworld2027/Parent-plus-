import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Support and safety'); await page.waitForTimeout(4000);
const net=[]; page.on('response',async r=>{if(r.url().includes('support')||r.url().includes('notice')||r.url().includes('/rpc/')){let b='';try{b=(await r.text()).slice(0,240)}catch{} net.push(r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)+' '+b)}});
const sec=async()=>((await texts(page)).match(/Support and safety cases.*?Report a problem/)||[''])[0];
const ID='support-cases-V4-S-44';
console.log('OPEN',await sec()); await shot(page,'support-cases-Q25-load','01-on-open');
if(/could not be loaded/.test(await sec())){await page.getByRole('button',{name:'Try again'}).click(); await page.waitForTimeout(4000); console.log('RETRY',await sec()); await shot(page,'support-cases-Q25-load','02-after-try-again');}
await page.getByLabel('Case summary').fill('Child was hurt at pick-up');
await page.getByText('safety',{exact:true}).click(); await page.waitForTimeout(300);
if(/Urgency: normal/.test(await sec())) await page.getByText(/Urgency: normal/).click();
await page.waitForTimeout(300); await shot(page,ID,'03-before-add-urgent');
const t0=Date.now(); await page.getByRole('button',{name:'Add case',exact:true}).click();
for(let i=0;i<15;i++){await page.waitForTimeout(1000); if(/Child was hurt/.test(await sec()))break;}
console.log('ms',Date.now()-t0); await page.waitForTimeout(1500);
console.log('AFTER',await sec()); await shot(page,ID,'04-after-add-urgent');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
