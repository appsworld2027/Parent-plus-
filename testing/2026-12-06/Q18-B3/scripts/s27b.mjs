import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
const seg=async(a,b)=>{const t=await texts(page);const i=t.indexOf(a),j=t.indexOf(b,i+1);return i<0?'(missing '+a+')':t.slice(i,j<0?i+700:j)};
const toRia=async()=>{await page.getByRole('tab',{name:/Students/}).click(); await settle(page); await page.waitForTimeout(1200); await page.getByText('Ria Test',{exact:true}).first().click(); await page.waitForTimeout(3500);};
await toRia(); console.log('AFTER RELOAD',await seg('Ria Test · December','Child card: monthly')); await shot(page,'child-card-V4-S-27','03-after-new-session');
if(await page.getByRole('button',{name:'Approve card'}).count()){await page.getByRole('button',{name:'Approve card'}).click(); await page.waitForTimeout(2000);}
// correct attendance via Today -> Open classes and attendance
await page.getByRole('tab',{name:/Today/}).click(); await settle(page); await page.waitForTimeout(1000);
await page.getByRole('button',{name:'Open classes and attendance'}).click(); await settle(page); await page.waitForTimeout(2500);
console.log('CLASSES',(await texts(page)).slice(0,1800)); await shot(page,'child-card-V4-S-27','04-classes');
console.log(JSON.stringify(await page.getByRole('button').allInnerTexts()));
await page.getByRole('button',{name:'Attendance for Q25 Clay Saturday at 07:00'}).click(); await settle(page); await page.waitForTimeout(2500);
console.log('ATT',(await texts(page)).slice(0,1500)); await shot(page,'child-card-V4-S-27','05-attendance-screen');
await page.getByText('absent',{exact:true}).nth(2).click(); await page.waitForTimeout(800);
const vis=await page.locator('input,textarea').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')||e.placeholder)); console.log('INPUTS',JSON.stringify(vis));
const reason=page.getByLabel('Reason for the correction'); await reason.fill('Q25 test correction: Ria was absent'); await page.waitForTimeout(800);
console.log('MID',(await texts(page)).match(/Showing saved.*?Save attendance to class/)?.[0]);
console.log('BTNS',JSON.stringify(await page.getByRole('button').evaluateAll(b=>b.filter(x=>/Save|Correct|Reopen/.test(x.innerText)).map(x=>[x.innerText,x.getAttribute('aria-disabled'),x.disabled]))));
const cands=['Save correction with reason']; for(const c of cands){const b=page.getByRole('button',{name:c}); if(await b.count() && await b.isEnabled()){console.log('CLICK',c); await b.click(); break;}} await page.waitForTimeout(4500);
console.log('ATT AFTER',(await texts(page)).match(/Showing saved.*?Save attendance to class/)?.[0]); await shot(page,'child-card-V4-S-27','06-attendance-corrected');
await toRia(); console.log('CARD AFTER CHANGE',await seg('Ria Test · December','Child card: monthly')); await shot(page,'child-card-V4-S-27','07-card-after-record-change');
console.log(JSON.stringify(log)); await browser.close();
