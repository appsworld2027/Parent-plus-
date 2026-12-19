import {open,BASE,shot,texts,PW} from './lib.mjs';
const {browser,ctx,page,log}=await open();
const net=[]; page.on('response',async r=>{if(r.url().includes('/rpc/')||(r.url().includes('/rest/')&&r.request().method()!=='GET')){let b='';try{b=(await r.text()).slice(0,160)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)+' '+b)}});
await page.goto(BASE); await page.getByLabel('Email address').waitFor(); await page.waitForTimeout(2500);
await page.getByLabel('Email address').fill(process.argv[2]); await page.getByLabel('Password',{exact:true}).fill(PW);
await page.getByRole('button',{name:'Sign in',exact:true}).click(); await page.getByText('Sign out').waitFor({timeout:30000}); await page.waitForTimeout(2000);
const ID='staff-roles-V4-S-40';
await page.getByRole('button',{name:/Open Q25 Clay Saturday/}).click(); await page.waitForTimeout(4000);
console.log('CLASS',await texts(page)); await shot(page,ID,'11-assistant-class');
console.log(JSON.stringify(await page.getByRole('button').allInnerTexts()));
await page.getByRole('button',{name:'Mark everyone present'}).click(); await page.waitForTimeout(500);
// set Aarav absent: third 'absent' chip group -> first occurrence belongs to Aarav (alphabetical)
await page.getByText('absent',{exact:true}).first().click(); await page.waitForTimeout(500);
await shot(page,ID,'12-assistant-marked'); net.length=0;
const sv=page.getByRole('button',{name:'Save attendance'}); await sv.click(); await sv.click({timeout:700}).catch(()=>console.log('2nd tap blocked'));
await page.waitForTimeout(5000); console.log('AFTER SAVE',await texts(page)); await shot(page,ID,'13-assistant-saved');
console.log('NETSAVE',net.join('\n')); net.length=0;
// try again: back to classes and reopen, try a second save (correction)
if(await page.getByRole('button',{name:'Back to classes'}).count()){await page.getByRole('button',{name:'Back to classes'}).click(); await page.waitForTimeout(2000);}
console.log('LIST',await texts(page));
const o=page.getByRole('button',{name:/Open Q25 Clay Saturday/}); if(await o.count()){await o.click(); await page.waitForTimeout(3500); console.log('REOPEN',await texts(page)); await shot(page,ID,'14-assistant-reopen');
 if(await page.getByRole('button',{name:'Save attendance'}).count()){await page.getByText('present',{exact:true}).first().click(); await page.getByRole('button',{name:'Save attendance'}).click(); await page.waitForTimeout(4000); console.log('SECOND SAVE',await texts(page)); await shot(page,ID,'15-assistant-second-save');}}
console.log('NET',net.join('\n')); console.log(JSON.stringify(log)); await browser.close();
