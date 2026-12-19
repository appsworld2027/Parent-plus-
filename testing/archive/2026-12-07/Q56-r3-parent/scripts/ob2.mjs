export default async function({coach:page,L,log}){
  const ta=page.getByLabel('Observation text');
  for(const [l,n] of [['10000',10000],['10001',10001]]){ await ta.fill('a'.repeat(n)); await page.waitForTimeout(500); const len=(await ta.inputValue()).length; const cnt=(await L.lines(page,/\/10,000 characters/i,6000))[0]; await page.getByRole('button',{name:'Save feedback changes'}).click(); await page.waitForTimeout(4000); const msg=(await L.lines(page,/too long|10,000|revision|could not|characters/i,30000)).slice(0,4).join(' | ').slice(0,260); log(`${l}: value length ${len}; counter "${cnt}"; after save: ${msg}`); await ta.scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,'parent-prd-trace-X-147',`obs-${l}`); }
}
