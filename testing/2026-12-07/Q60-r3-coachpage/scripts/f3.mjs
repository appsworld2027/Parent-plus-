import {openCP,F} from './cpl.mjs';
export default async function({page,L,log}){
  const P='coach-plus-coach-page-'; await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
  const msg=async()=>(await page.getByTestId('coach-page-message').allInnerTexts()).join('/');
  // stop sharing -> Off state
  await page.getByRole('button',{name:'Stop sharing'}).click(); await page.waitForTimeout(3000).catch(()=>{});
  const cf=page.getByRole('button',{name:/^(Confirm|Yes|Stop)/}); if(await cf.count()) { await cf.first().click(); await page.waitForTimeout(2500); }
  log('status='+await page.getByTestId('coach-page-status').innerText()+' msg='+await msg()+' share btn='+await page.getByRole('button',{name:'Share page by link'}).count());
  await page.evaluate(()=>window.scrollTo(0,0)); for(const id of ['CP-01','CP-13']) await L.shot(page,P+id,'01-off-state-label-activity');
  log('label Activity count='+await page.getByLabel('Activity',{exact:true}).count()+' Sport='+await page.getByText('Sport',{exact:true}).count());
  // reload equality for valid values
  const sets={activity:["Zoë O'Neil-D’Souza",'आरव शर्मा','  padded activity  '],age:['आरव शर्मा',"Zoë O'Neil-D’Souza",'  3 to 7  '],area:['आरव शर्मा','Zoë Nagar','  Indiranagar  '],price:['आरव शर्मा',"Zoë O'Neil-D’Souza",'  Fictional 1500 per month  ']};
  const base={activity:'q60 Pottery',about:'q60 weekend clay classes for young kids in a small group',age:'3 to 7 years',area:'Koramangala, Bengaluru',price:'Fictional 1500 per month'};
  for(const [k,vals] of Object.entries(sets)) for(const v of vals){
    for(const [kk,l] of Object.entries(F)) await page.getByLabel(l,{exact:true}).fill(kk===k?v:base[kk]);
    await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(2500);
    const m=await msg(); await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
    const got=await page.getByLabel(F[k],{exact:true}).inputValue(); log(`reload ${k} sent="${v}" got="${got}" equal=${got===v} trimmedEqual=${got===v.trim()} msg=${m.slice(0,40)}`);
  }
  for(const [kk,l] of Object.entries(F)) await page.getByLabel(l,{exact:true}).fill(base[kk]); await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(2500);
  // keyboard flow: Tab from Price note -> Save -> Preview -> Share via Enter
  await page.getByLabel('Price note',{exact:true}).focus(); const seq=[]; 
  await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>document.activeElement.innerText)); await page.keyboard.press('Enter'); await page.waitForTimeout(2500); seq.push('saveMsg='+await msg());
  await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>document.activeElement.innerText)); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); seq.push('previewCards='+await page.getByText('Fictional Coach R3 Shared Two').count());
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); seq.push(await page.evaluate(()=>document.activeElement.innerText)); 
  log('keyboard: '+seq.join(' > '));
  const sh=page.getByRole('button',{name:'Share page by link'}); await sh.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(3500); log('share via Enter: status='+await page.getByTestId('coach-page-status').innerText()+' msg='+await msg());
  await page.getByTestId('coach-page-status').scrollIntoViewIfNeeded(); await L.shot(page,P+'X-038','02-shared-by-keyboard');
}
