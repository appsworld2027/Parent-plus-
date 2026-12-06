import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Support and safety'); await page.waitForTimeout(1500);
console.log(JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.tagName,e.getAttribute('aria-label'),e.placeholder]))));
const net=[]; page.on('response',async r=>{if(r.url().includes('supabase')&&r.request().method()!=='GET'){let b='';try{b=(await r.text()).slice(0,200)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)+' '+b)}});
page.on('request',r=>{if(!/vercel\.app|supabase\.co/.test(r.url()))net.push('EXTERNAL '+r.url().slice(0,120))});
// S-43
const raw='Ria Test could not save. Her mother Meera Sen called aarav@x.com on 9876543210. Key sb_secret_Zk3pQ9wX2mLr7TnV5bYcQ8dE failed.';
const ta=page.getByPlaceholder(/went wrong|Describe/i).first();
console.log('problem box count',await ta.count());
await ta.fill(raw); await shot(page,'support-cases-V4-S-43','01-raw-typed');
await page.getByRole('button',{name:'Prepare report',exact:true}).click(); await page.waitForTimeout(2000);
const t=await texts(page); console.log('AFTER PREPARE',(t.match(/Report a problem \| Technical.*?Connection status/)||[t.slice(0,1500)])[0]);
await shot(page,'support-cases-V4-S-43','02-preview');
console.log('VALUES',JSON.stringify(await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label'),e.value,e.readOnly]))));
console.log('NET43',net.join('\n')); net.length=0;
// share
page.on('dialog',d=>{net.push('DIALOG '+d.message().slice(0,200));d.dismiss()});
await page.evaluate(()=>{window.__shared=[];navigator.share=(d)=>{window.__shared.push(d);return Promise.resolve()};const w=window.open;window.open=(u,...a)=>{window.__shared.push({open:u});return null};try{navigator.clipboard.writeText=(x)=>{window.__shared.push({clip:x});return Promise.resolve()}}catch(e){}});
await page.getByRole('button',{name:'Share problem report'}).click(); await page.waitForTimeout(2000);
console.log('SHARED',JSON.stringify(await page.evaluate(()=>window.__shared)));
console.log('AFTER SHARE',(await texts(page)).match(/Report a problem \| Technical.*?Connection status/)?.[0]);
await shot(page,'support-cases-V4-S-43','03-after-share');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
