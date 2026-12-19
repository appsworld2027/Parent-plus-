export default async function({parent:page,L,log}){
  for(const n of ['Allow class photos of my child','Allow class videos of my child','Allow approved class media to be shared with linked parents','I am the guardian and confirm these choices']) await page.getByRole('checkbox',{name:n,exact:true}).click().catch(e=>log('cb miss '+n));
  await page.getByRole('button',{name:'Save my media choices'}).click(); await page.waitForTimeout(3500);
  const t=await L.text(page,6000); const a=t.indexOf('Class media choices'); log(t.slice(a,a+1100).replace(/\n+/g,' / ')); await L.shot(page,'parent-prd-trace-X-206','01-media-choices-saved');
}
