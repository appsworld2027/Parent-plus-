import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Settings and account');
await page.getByText('Settings',{exact:true}).last().click(); await page.waitForTimeout(3500);
const net=[]; page.on('response',async r=>{if(r.url().includes('/rpc/')||(r.url().includes('/rest/')&&r.request().method()!=='GET')){let b='';try{b=(await r.text()).slice(0,200)}catch{} net.push(Date.now()+' '+r.status()+' '+r.request().method()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)+' '+b)}});
const D=(s)=>(texts(page)).then(t=>console.log(s,(t.match(/Close my account.*?Back to support/)||[''])[0]));
await D('ON OPEN');
if(await page.getByRole('button',{name:'Cancel closure request'}).count()){await page.getByRole('button',{name:'Cancel closure request'}).click(); await page.waitForTimeout(6000);}
await D('AFTER CANCEL'); await shot(page,'account-export-closure-V4-S-45','06-after-cancel');
await page.getByRole('button',{name:'Request account closure'}).click(); await page.waitForTimeout(1000);
const yes=page.getByRole('button',{name:'Yes, request closure'});
await yes.click(); await yes.click({timeout:1500}).catch(()=>console.log('second tap: button gone/disabled'));
for(let i=0;i<8;i++){await page.waitForTimeout(1000); const t=await texts(page); if(/Closure requested/.test(t)){console.log('requested visible after ~',i+1,'s');break}}
await D('AFTER RE-REQUEST'); await shot(page,'account-export-closure-V4-S-45','07-after-rerequest-double-tap');
console.log(net.join('\n')); net.length=0;
await page.getByRole('button',{name:'Cancel closure request'}).click(); await page.waitForTimeout(6000);
await D('FINAL CANCEL'); await shot(page,'account-export-closure-V4-S-45','08-final-cancel');
console.log(net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
