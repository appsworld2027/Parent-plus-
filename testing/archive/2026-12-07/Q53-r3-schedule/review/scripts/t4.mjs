export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 const ev=[]; L.trace(page,ev,/rpc\//);
 const msgs=async()=> (await L.text(page,20000)).split('\n').filter(l=>/name|Stage \d|120|give it|approved|could not|Give every/i.test(l)).join(' | ');
 await page.getByLabel('Stage 2 name',{exact:true}).fill('');
 await page.getByRole('button',{name:'Approve path',exact:true}).click(); await page.waitForTimeout(2500);
 log('EMPTY msgs: '+await msgs()); log('calls: '+ev.filter(e=>/publish|teaching/i.test(e)).length); await H.shots(page,['teaching-path-SC-014'],'R01-empty-name');
 await page.getByLabel('Stage 2 name',{exact:true}).fill('x'.repeat(121));
 await page.getByRole('button',{name:'Approve path',exact:true}).click(); await page.waitForTimeout(2500);
 log('121 msgs: '+await msgs()); log('calls: '+ev.filter(e=>/publish|teaching/i.test(e)).length); await H.shots(page,['teaching-path-X-004'],'R01-121');
 await page.getByLabel('Stage 2 name',{exact:true}).fill("Robert'); DROP TABLE students;--");
 await page.getByLabel('Stage 1 name',{exact:true}).fill('<script>alert(1)</script>');
 await page.getByRole('button',{name:'Approve path',exact:true}).click(); await page.waitForTimeout(3500);
 log('OK msgs: '+(await L.text(page,20000)).split('\n').filter(l=>/approved|Approved|kept in this browser|can see version/i.test(l)).join(' | ')); log(ev.filter(e=>/publish|teaching/i.test(e)).join('\n').slice(0,400));
 await page.locator('text=Approved version').first().scrollIntoViewIfNeeded().catch(()=>{});
 await H.shots(page,['teaching-path-SC-012','teaching-path-X-006'],'R01-approved');
}
