export default async function({parent:page,L,log,q}){
  const lab=async()=>((await L.text(page,6000)).match(/(Running late|Missing today|Dropped off) · sent to coach at [\d:]+/)||['none'])[0];
  for(const k of ['Missing today','Running late']){ const t0=Date.now(); await page.getByRole('button',{name:k,exact:true}).click(); const seq=[]; for(let i=0;i<16;i++){ await page.waitForTimeout(500); const l=await lab(); if(!seq.length||seq[seq.length-1][1]!==l) seq.push([((Date.now()-t0)/1000).toFixed(1),l]); } log('tap '+k+': '+JSON.stringify(seq)); }
  await page.getByText('Today’s class').first().scrollIntoViewIfNeeded(); await L.shot(page,'parent-quick-signals-X-023','14-lag');
}
