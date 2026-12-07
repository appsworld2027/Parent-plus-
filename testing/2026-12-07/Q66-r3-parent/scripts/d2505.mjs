export default async function({page,L,log}){
  const ID='QA-DEF-2505'; const ev=[]; L.trace(page,ev,/support_cases/);
  const openSup=async()=>{ await page.getByRole('button',{name:'Menu',exact:true}).click(); await page.waitForTimeout(500); await page.getByText('Support and safety',{exact:true}).first().click(); };
  for(let i=1;i<=6;i++){
    if(i===4){ await page.reload({waitUntil:'domcontentloaded'}); await L.waitToday(page); }
    await openSup(); await page.waitForTimeout(i%2? 600: 3000); // some opens are read early, some late
    await page.waitForTimeout(2500);
    const t=await L.text(page,3000);
    log(`open ${i}: couldNotLoad=${/Cases could not be loaded/.test(t)} tryAgain=${await page.getByRole('button',{name:'Try again'}).count()} noOpen=${/No open cases\./.test(t)}`);
    await L.shot(page,ID,`0${i}-open`);
    await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(i===2?200:1500); // open 3 starts right after a quick tab switch
  }
  const n=ev.filter(e=>/REQ/.test(e)).length, f=ev.filter(e=>/FAIL/.test(e)); log(`support_cases requests=${n} failed/aborted=${f.length} ${f.join(' ; ')}`);
}
