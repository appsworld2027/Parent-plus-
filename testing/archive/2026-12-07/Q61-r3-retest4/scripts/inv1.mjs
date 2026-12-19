// QA-PC-007: Fees (Dec shown) > Create monthly invoices; read month, choose Dec, double-click create, read result
export default async function({page,L,log,q}){
  const id='core-fees-X-042';
  { const b=page.getByRole('button',{name:'Back to fees',exact:true}); if(await b.count()){ await b.click(); await page.waitForTimeout(1500);} }
  await page.getByRole('tab',{name:'Fees',exact:true}).click(); await page.waitForTimeout(2500);
  log('FEES screen chips: '+JSON.stringify((await L.buttons(page)).filter(b=>/^(✓ )?(Nov|Dec|Jan|Feb)/.test(b))));
  await page.getByRole('button',{name:'Create monthly invoices',exact:true}).click(); await page.waitForTimeout(2500);
  let t=await L.text(page,3000); log('OPEN: '+t.split('\n').filter(l=>/Invoices for|invoices ·|Dec|Jan|Feb|Due on/.test(l)).join(' | ')); await L.shot(page,id,'01-monthly-invoices-open');
  const want=q.get('month'); if(want){ await page.getByRole('button',{name:want,exact:true}).click(); await page.waitForTimeout(2000); t=await L.text(page,3000); log('AFTER chip '+want+': '+t.split('\n').filter(l=>/Invoices for|invoices ·|Create|Confirm|✓/.test(l)).join(' | ')); log('buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Create|Confirm|Back|Dec|Jan|Feb/.test(b)))); await L.shot(page,id,'02-month-selected-'+want); }
  const c=page.getByRole('button',{name:'Create these invoices',exact:true}); if(await c.count()){ log('create button: '+await c.first().innerText()); await c.first().click(); await page.waitForTimeout(1200); t=await L.text(page,3000); log('CONFIRM: '+t.split('\n').filter(l=>/Confirm|invoices for|December|January|February|Yes|Cancel/.test(l)).join(' | ')); await L.shot(page,id,'03-confirm-text');
    const y=page.getByRole('button',{name:/^(Yes|Confirm|Create)/}); log('confirm buttons: '+JSON.stringify((await L.buttons(page)).filter(b=>/Yes|Confirm|Create|Cancel/.test(b))));
    if(q.get('dbl')){ const cf=page.getByRole('button',{name:/^(Yes, create|Confirm)/}).first(); await cf.dblclick(); await page.waitForTimeout(6000); t=await L.text(page,3500); log('AFTER dblclick: '+t.split('\n').filter(l=>/created|invoice|Created|could/i.test(l)).slice(0,8).join(' | ')); await L.shot(page,id,'04-after-double-click'); } }
}
