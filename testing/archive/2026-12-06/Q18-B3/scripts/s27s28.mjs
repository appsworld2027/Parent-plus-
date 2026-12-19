import {open,BASE,shot,texts,signin,menu,settle} from './lib.mjs';
const {browser,ctx,page,log}=await open();
await signin(page,process.argv[2]);
const net=[]; page.on('response',async r=>{if(r.url().includes('/rpc/')||(r.url().includes('/rest/')&&r.request().method()!=='GET')){let b='';try{b=(await r.text()).slice(0,160)}catch{} net.push(r.status()+' '+r.url().replace(/^https:\/\/[^/]+/,'').slice(0,60)+' '+b)}});
const seg=async(a,b)=>{const t=await texts(page);const i=t.indexOf(a),j=t.indexOf(b,i+1);return i<0?'(missing '+a+')':t.slice(i,j<0?i+700:j)};
// S-28 on Post
await page.getByRole('tab',{name:/Post/}).click(); await settle(page); await page.waitForTimeout(1000);
await page.getByText('Fine motor',{exact:true}).click(); await page.waitForTimeout(800);
const vals=await page.locator('input,textarea').evaluateAll(es=>es.map(e=>[e.getAttribute('aria-label')||e.placeholder,e.value]));
console.log('POST after tick Fine motor',JSON.stringify(vals.filter(v=>/home|Try/i.test(v[0]))), await seg('Skills worked on','Observation photo'));
await shot(page,'core-v4-S-28','01-post-tick-fine-motor');
// S-28 on student page
await page.getByRole('tab',{name:/Students/}).click(); await settle(page); await page.waitForTimeout(1200);
await page.getByText('Ria Test',{exact:true}).first().click(); await page.waitForTimeout(3500);
console.log('SKILLS0',await seg('Skills: Ria Test','Portfolio'));
await page.getByText('☐ Rolls a coil').click().catch(async()=>await page.getByText('Rolls a coil').click()); await page.waitForTimeout(3000);
console.log('SKILLS1',await seg('Skills: Ria Test','Portfolio')); await shot(page,'core-v4-S-28','02-student-tick-coil');
await page.getByText(/Rolls a coil/).click(); await page.waitForTimeout(3000);
console.log('SKILLS2',await seg('Skills: Ria Test','Portfolio')); await shot(page,'core-v4-S-28','03-student-untick');
// S-27 card
console.log('CARD',await seg('Ria Test · December','Child card: monthly')); await shot(page,'child-card-V4-S-27','01-thin-card');
net.length=0;
await page.getByRole('button',{name:'Approve card'}).click(); await page.waitForTimeout(4000);
console.log('CARD AFTER APPROVE',await seg('Ria Test · December','Child card: monthly')); await shot(page,'child-card-V4-S-27','02-approved');
console.log('NET',net.join('\n'));
console.log(JSON.stringify(log)); await browser.close();
