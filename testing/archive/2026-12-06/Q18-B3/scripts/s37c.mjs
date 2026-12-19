import {open,BASE,shot,texts,signin,settle} from './lib.mjs';
const ID='attendance-patterns-V4-S-37';
for(const step of ['dismiss','reload']){
const {browser,page,log}=await open();
await signin(page,process.argv[2]); await settle(page); await page.waitForTimeout(3000);
if(step==='dismiss'){ const html=await page.content(); console.log('wa.me present:',/wa\.me|whatsapp:\/\//i.test(html));
 await page.getByRole('button',{name:'Dismiss for Aarav Test'}).click(); await page.waitForTimeout(3000);}
const t=await texts(page); console.log(step,'checkin card visible:',/Worth a kind check-in/.test(t), '| urgent notices:', (t.match(/Urgent case SC-[A-Z0-9]+ needs you/g)||[]).join(','));
await shot(page,ID,'05-after-'+step);
await browser.close();}
