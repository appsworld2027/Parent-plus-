import {openCP,F} from './cpl.mjs';
export default async function({page,L,log}){
  const P='coach-plus-coach-page-'; await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
  const base={activity:'q60 Pottery',about:'q60 weekend clay classes for young kids in a small group',age:'3 to 7 years',area:'Koramangala, Bengaluru',price:'Fictional 1500 per month'};
  const sets={age:['आरव शर्मा',"Zoë O'Neil-D’Souza",'  3 to 7  '],area:['आरव शर्मा','Zoë Nagar','  Indiranagar  '],price:['आरव शर्मा',"Zoë O'Neil-D’Souza"]};
  for(const [k,vals] of Object.entries(sets)) for(const v of vals){
    for(const [kk,l] of Object.entries(F)) await page.getByLabel(l,{exact:true}).fill(kk===k?v:base[kk]);
    await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(4000);
    const alerts=(await page.locator('[role=alert]').allInnerTexts()).join('/').slice(0,80); const m=(await page.locator('body').innerText()).match(/(Draft saved[^\n]*|Changes saved[^\n]*|Before sharing[^\n]*|not saved[^\n]*)/); 
    await page.reload({waitUntil:'networkidle'}); await L.waitToday(page); await openCP(page,L);
    const got=await page.getByLabel(F[k],{exact:true}).inputValue(); log(`reload ${k} sent="${v}" got="${got}" equal=${got===v} trimmedEqual=${got===v.trim()} msg=${m?m[1]:''} alerts=${alerts}`);
    if(got===v.trim()) await L.shot(page,P+({age:'X-013',area:'X-017',price:'X-021'}[k]),'reload-'+k+'-'+Buffer.from(v).toString('hex').slice(0,6));
  }
  for(const [kk,l] of Object.entries(F)) await page.getByLabel(l,{exact:true}).fill(base[kk]); await page.getByRole('button',{name:/^(Save draft|Save changes)$/}).click(); await page.waitForTimeout(3500);
  await page.getByRole('button',{name:'Share page by link'}).click(); await page.waitForTimeout(4000); log('reshared status='+await page.getByTestId('coach-page-status').innerText());
}
