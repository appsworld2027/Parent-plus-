export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Repeat a class weekly'}).click().catch(()=>{});
 await page.getByLabel('Starting from',{exact:true}).fill('2026-12-14'); await page.getByLabel('Generate up to',{exact:true}).fill('2026-12-14');
 await page.getByRole('button',{name:'Tuesday',exact:true}).click(); await page.getByRole('button',{name:'Monday',exact:true}).click();
 await page.getByRole('button',{name:'Preview dates'}).click(); await page.waitForTimeout(3000);
 log((await L.lines(page,/will be created|No classes|Nothing new|Skipped|Pick at least|^Create/,20000)).join(' | '));
 await page.getByText('No classes to create').scrollIntoViewIfNeeded().catch(()=>{}); await H.shots(page,['repeating-classes-SC-010'],'01-all-skipped');
}
