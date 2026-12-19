import * as H from './h5.mjs';
export default async function({coach:page,L,log,q}){ const t=await H.text(page,12000); const i=t.indexOf('Needs you'); log('slot: '+t.slice(i,i+420).replace(/\n/g,' | '));
  await H.shotAt(page,'coach-v3-nav-today-SC-016','01-messages-slot','Open messages from',{exact:false}).catch(()=>{});
  await page.getByRole('button',{name:"Open messages from Ria Q58 Test's family"}).scrollIntoViewIfNeeded(); await H.shot(page,'coach-v3-nav-today-SC-016','02-message-row');
  await page.getByRole('button',{name:"Open messages from Ria Q58 Test's family"}).click(); await page.waitForTimeout(3000); const t2=await H.text(page,3000); log('after tap: '+t2.replace(/\n/g,' | ').slice(0,700)); await H.shot(page,'coach-v3-nav-today-SC-017','01-after-tap-message'); }
