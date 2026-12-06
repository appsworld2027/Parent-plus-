import {open,BASE,shot,texts,signin,menu} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Support and safety'); await page.waitForTimeout(1500);
const net=[]; page.on('response',async r=>{if(r.url().includes('supabase')&&r.request().method()!=='GET'){let b='';try{b=(await r.text()).slice(0,240)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,90)+' '+b)}});
const sec=async()=>((await texts(page)).match(/Support and safety cases.*?Report a problem/)||[''])[0];
const ID='support-cases-V4-S-44';
// negative: empty summary
await page.getByRole('button',{name:'Add case',exact:true}).click(); await page.waitForTimeout(1500);
console.log('EMPTY',await sec()); await shot(page,ID,'00-empty-refused');
// phone number in summary (negative)
await page.getByLabel('Case summary').fill('Call 9876543210 about pickup');
await page.getByRole('button',{name:'Add case',exact:true}).click(); await page.waitForTimeout(2500);
console.log('PHONE',await sec()); await shot(page,'support-cases-Q25-phone','01-phone-in-summary');
await page.getByLabel('Case summary').fill('Child was hurt at pick-up');
await page.getByText('safety',{exact:true}).click(); await page.waitForTimeout(400);
await page.getByText(/Urgency: normal/).click(); await page.waitForTimeout(400);
console.log('BEFORE',await sec()); await shot(page,ID,'01-before-add');
const add=page.getByRole('button',{name:'Add case',exact:true});
await add.click(); await add.click({timeout:800}).catch(()=>console.log('2nd tap not possible'));
await page.waitForTimeout(5000);
console.log('AFTER',await sec()); await shot(page,ID,'02-after-add');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
