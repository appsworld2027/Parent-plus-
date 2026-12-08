export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 await page.getByRole('button',{name:'Confirm cancel class',exact:true}).click(); await page.waitForTimeout(4000);
 log('cancel: '+(await L.text(page,2500)).split('\n').filter(l=>/cancel|notice|famil|told/i.test(l)).join(' | '));
 await H.shots(page,['cancel-reason-X-010'],'R01-cancelled');
 const n=page.getByRole('button',{name:/Send notice to/}); log('notice btn '+await n.count()); if(await n.count()){ log(await n.first().innerText()); await n.first().click(); await page.waitForTimeout(4500); log('after: '+(await L.text(page,2500)).split('\n').filter(l=>/notice|told|famil|sent/i.test(l)).join(' | ')); }
 await H.shots(page,['cancel-reason-X-010'],'R02-notice-sent');
}
