import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
await menu(page,'Staff and roles'); await settle(page);
const ID='staff-roles-V4-S-40';
const net=[]; page.on('response',async r=>{if(r.url().includes('/rpc/')){let b='';try{b=(await r.text()).slice(0,200)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,70)+' '+b)}});
const sec=async()=>((await texts(page)).match(/Assistants \|.*?Or invite by link/)||[''])[0];
const add=async(email,days,label)=>{await page.getByLabel('Assistant email').fill(email); await page.getByLabel('Access days').fill(days);
  await page.getByRole('button',{name:'Add assistant'}).click(); await page.waitForTimeout(3500); console.log(label,await sec()); await shot(page,ID,label);};
console.log('INITIAL',await sec());
// no batch chosen yet?
await add('qa-q25-0406-assistant@example.test','90','01-no-batch-selected');
// select batch chip in assistants section (second occurrence)
await page.getByText('Q25 Clay Saturday',{exact:true}).nth(1).click(); await page.waitForTimeout(300);
await add('nobody-q25-'+Date.now()+'@example.test','90','02-unknown-email');
await add('not-an-email','90','03-invalid-email');
await add('qa-q25-0406-assistant@example.test','0','04-days-0');
await add('qa-q25-0406-assistant@example.test','100000','05-days-huge');
await add('QA-Q25-0406-ASSISTANT@example.test','90','06-valid-uppercase');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
