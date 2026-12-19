export default async function({S,L,log,q}){ const page=S.coach.page; const ev=[]; L.trace(page,ev,/rpc\//);
 // empty reason first
 await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(1500);
 log('EMPTY: '+(await L.lines(page,/reason|cancel|Enter/i,3000)).slice(0,8).join(' | '));
 await page.getByLabel('Reason for cancelling (families will see it)').fill('Teacher unwell (fictional Q53)');
 await page.getByRole('button',{name:'Confirm cancel class'}).click(); await page.waitForTimeout(3500);
 log('AFTER: '+(await L.text(page,3500)).split('\n').slice(20,60).join(' | ')); log(JSON.stringify((await L.buttons(page)).slice(17)));
 await L.shot(page,'dbg','cancelled'); log(ev.join('\n'));
}
