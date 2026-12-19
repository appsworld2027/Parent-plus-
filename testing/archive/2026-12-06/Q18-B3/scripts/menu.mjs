import {open,BASE,shot,texts,signin} from './lib.mjs';
const [,,email,tag='owner',w='390',h='844']=process.argv;
const {browser,ctx,page,log}=await open({viewport:{width:+w,height:+h}});
await signin(page,email);
const openMenu=async()=>{await page.getByText('☰',{exact:true}).first().click();await page.waitForTimeout(1500);};
await openMenu();
const t=await texts(page); console.log('MENU:',t);
await shot(page,`coach-v3-menu-toast-Q25-${tag}-${w}`,'00-menu-root');
const rows=await page.getByRole('button').evaluateAll(b=>b.map(x=>x.innerText.replace(/\n+/g,' / ')).filter(Boolean));
console.log('BUTTONS',JSON.stringify(rows));
const titles=process.argv[6]?process.argv[6].split('|'):['Families','Workshops','All coach journeys','My Teaching Path','Child cards','My Class Page','Waitlist and seats','My Week','Packs, terms, camps','Quick start','Reports','Messages and announcements','Updates','Trials','Batches','Profile and verification','Listing','Staff and roles','Support and safety','Settings and account','Activity history'];
for(const ti of titles){
  try{
    await page.goto(BASE); await page.waitForTimeout(3500);
    if(!(await page.getByText('☰',{exact:true}).count())){await signin(page,email);} 
    await openMenu();
    const loc=page.getByText(ti,{exact:true}).first();
    if(!(await loc.count())){console.log('ROW',ti,'=> NOT IN MENU');continue}
    const t0=Date.now(); await loc.click(); await page.waitForTimeout(2500);
    const after=await texts(page);
    const sel=await page.getByRole('tab',{selected:true}).allInnerTexts().catch(()=>[]);
    console.log('ROW',ti,'=> tab',JSON.stringify(sel),'ms',Date.now()-t0,'|',after.slice(0,450));
    await shot(page,`coach-v3-menu-toast-Q25-${tag}-${w}`,'row-'+ti.replace(/[^a-z]+/gi,'-'));
  }catch(e){console.log('ROW',ti,'ERR',e.message.slice(0,120))}
}
console.log(JSON.stringify(log));
await browser.close();
