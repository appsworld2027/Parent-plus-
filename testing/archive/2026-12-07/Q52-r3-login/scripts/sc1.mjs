export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Support and safety');
  const sum=page.getByLabel('Case summary',{exact:true}); const open=page.getByRole('button',{name:'Open a case',exact:true});
  const casesTxt=async()=>{ const t=await L.text(page,20000); const i=t.search(/Private to you/); const j=t.search(/Open a case/); return sw(t.slice(i,j)).slice(0,420); };
  await sum.fill('Fictional fee question Q52'); await page.getByRole('button',{name:'Category fee'}).click(); await open.click(); await page.waitForTimeout(2500); out('sc-add-normal',await casesTxt());
  await sum.fill(''); await open.click(); await page.waitForTimeout(1500); out('sc-blank',await casesTxt()); await L.cshot(page,'sc-blank');
  await sum.fill('x'.repeat(301)); out('sc-301-field-len',(await sum.inputValue()).length); await open.click(); await page.waitForTimeout(2000); out('sc-301-result',await casesTxt()); await L.cshot(page,'sc-301');
  await sum.fill('y'.repeat(300)); await open.click(); await page.waitForTimeout(2500); out('sc-300',await casesTxt());
  await page.getByRole('button',{name:'Category safety'}).click(); await page.getByRole('button',{name:/Urgency: normal/}).click(); await sum.fill('Fictional urgent safety concern Q52'); await open.click(); await page.waitForTimeout(3000); out('sc-urgent',await casesTxt()); await L.cshot(page,'sc-order');
  out('btns',(await L.btns(page)).filter(x=>!/Category|Today|Schedule|Post|Students|Fees/.test(x)).join(' / ').slice(0,500));
}
