export default async function({page,L,log}){
  const dump=async(t)=>{ log('--- '+t); log((await L.text(page,2800)).replace(/\n/g,' | ')); log(JSON.stringify(await L.buttons(page))); };
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:/Open invoice for Aarav Test/}).first().click(); await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'View receipt',exact:true}).click(); await page.waitForTimeout(1500); await dump('view receipt'); await L.shot(page,'setup','receipt');
  await page.getByRole('button',{name:'Preview receipt to this family',exact:true}).click().catch(()=>{}); await page.waitForTimeout(1500); await dump('preview'); await L.shot(page,'setup','receipt-preview');
}
