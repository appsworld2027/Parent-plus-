export default async function({parent:page,L,log}){
  const seg=async(re)=>{ const t=await L.text(page,16000); return (await L.lines(page,re,16000)).slice(0,3).join(' | '); };
  const box=page.getByLabel('Message',{exact:true});
  for(const [l,n] of [['1000',1000],['1001',1001],['blank',0]]){ await box.fill(n?'m'.repeat(n):'   '); await page.getByRole('button',{name:'Send message'}).first().click(); await page.waitForTimeout(3000); const e=await seg(/1000|too long|characters|empty|blank|Write a message|could not/i); log('msg '+l+': '+e); await box.scrollIntoViewIfNeeded(); await L.shot(page,'parent-prd-trace-X-204',`msg-${l}`); }
  const ci=await page.evaluate(()=>[...document.querySelectorAll('textarea')].map(e=>e.value.length)); log('textarea lengths '+ci);
}
