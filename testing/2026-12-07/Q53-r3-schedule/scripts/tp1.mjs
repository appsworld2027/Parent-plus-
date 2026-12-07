export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\/|rest\/v1\/batch_teaching/);
 await H.openBatch(page,'Sunrise Under-10'); await page.getByLabel('Describe how you teach',{exact:true}).scrollIntoViewIfNeeded();
 const tp=async()=> (await L.text(page,16000)).split('\n').join(' | ');
 // blank
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click().catch(async()=>log('btn names: '+JSON.stringify((await H.controls(page)).filter(x=>/path|draft|sample|Skip|Next|Describe/i.test(x)))));
 await page.waitForTimeout(1200); log('BLANK: '+(await tp()).match(/(Describe how you teach, in a few sentences\.|Answer at least one[^|]*|Record or type[^|]*)/)?.[0]); await H.shots(page,['teaching-path-SC-013'],'01-blank');
 await page.getByLabel('Describe how you teach',{exact:true}).fill('I teach clay in three steps: feel the clay, shape a bowl, glaze it. (fictional Q53)');
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); await page.waitForTimeout(3000);
 log('DRAFT: '+(await tp()).split('Teaching path | ')[1]?.slice(0,900)); log(JSON.stringify((await H.controls(page)).filter(x=>/stage|Add|Approve|Share|line|Signs|When|words|Back|Continue/i.test(x))));
 await H.shots(page,['teaching-path-SC-012'],'01-draft');
 log(ev.join('\n'));
}
