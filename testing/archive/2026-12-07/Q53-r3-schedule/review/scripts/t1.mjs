export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await H.openBatch(page,'Sunrise Under-10');
 await page.getByLabel('Describe how you teach',{exact:true}).scrollIntoViewIfNeeded().catch(()=>{});
 log(JSON.stringify((await H.controls(page)).filter(x=>/path|draft|Describe|words|question/i.test(x))));
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click().catch(()=>log('nodraftbtn'));
 await page.waitForTimeout(1200); log('BLANK '+(await L.text(page,16000)).split('\n').filter(l=>/Describe how you teach, in a few/.test(l)).join('|'));
 await H.shots(page,['teaching-path-SC-013'],'R01-blank');
 await page.getByLabel('Describe how you teach',{exact:true}).fill('I teach clay in three steps: feel the clay, shape a bowl, glaze it. (fictional Q53R)');
 await page.getByRole('button',{name:'Create my draft path (simulated AI)'}).click(); await page.waitForTimeout(3000);
 log(JSON.stringify((await H.controls(page)).filter(x=>/stage|Add|Approve|Share|line|Signs|When|Back/i.test(x))));
}
