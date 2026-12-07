export default async function({page,L,log}){
  const sw=s=>s.replace(/\n+/g,' | '); const out=(k,v)=>log(`${k}: ${v}`);
  await page.goto(L.BASE,{waitUntil:'networkidle'}); await L.waitToday(page); await L.menu(page,'Settings and account'); await page.getByRole('button',{name:'Settings',exact:true}).first().click(); await page.waitForTimeout(2500);
  let t=await L.text(page,20000); const i=t.search(/Your data/); out('data-section',sw(t.slice(i-300,i+1800))); out('btns',(await L.btns(page)).join(' / ').slice(0,700)); await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await L.cshot(page,'ex-settings');
}
