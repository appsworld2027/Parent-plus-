export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 log(await page.locator('[aria-label*="Aarav"]').evaluateAll(es=>es.map(e=>e.getAttribute('role')+':'+e.getAttribute('aria-label'))).then(a=>a.join(' ; ')));
 await page.getByText('present',{exact:true}).nth(0).click(); await page.getByText('absent',{exact:true}).nth(1).click(); await page.getByText('present',{exact:true}).nth(2).click(); await page.waitForTimeout(500);
 await H.shots(page,['core-classes-attendance-X-016'],'02-marked');
 await page.getByRole('button',{name:'Save attendance to class'}).click(); await page.waitForTimeout(4000);
 log('after save: '+(await L.lines(page,/saved|Saved|Present|attendance|could not/i,5000)).slice(0,6).join(' | ')); await H.shots(page,['core-classes-attendance-X-016'],'03-saved');
 log(ev.filter(e=>/REQ|DONE/.test(e)&&!/safety/.test(e)).map(e=>e.slice(0,260)).join('\n'));
}
