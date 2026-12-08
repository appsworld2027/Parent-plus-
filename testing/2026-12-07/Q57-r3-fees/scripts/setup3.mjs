export default async function({page,L,log}){
  for(const n of ['Ria Test','Aarav Test','Kiara Test','Vihaan Test']){
    await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1200);
    const back=page.getByRole('button',{name:'Back to students',exact:true}); if(await back.count()) await back.click().catch(()=>{});
    await page.getByRole('button',{name:'View profile for '+n,exact:true}).click(); await page.waitForTimeout(2000);
    await page.getByRole('button',{name:'Add batch to this student',exact:true}).click(); await page.waitForTimeout(1200);
    if(n==='Ria Test'){ log(JSON.stringify(await L.buttons(page))); await L.shot(page,'setup','addbatch'); }
    const b=page.getByRole('button',{name:/Clay Juniors/}).first(); await b.click().catch(e=>log('no batch btn')); await page.waitForTimeout(800);
    const s=page.getByRole('button',{name:/^(Add|Save|Enrol|Confirm)/}).first(); log(n+' action btn: '+await s.innerText().catch(()=>'?')); await s.click().catch(()=>{}); await page.waitForTimeout(3000);
    log(n+': '+(await L.lines(page,/Clay Juniors|not in a batch|Enrol/i,3000)).slice(0,3).join(' | '));
  }
}
