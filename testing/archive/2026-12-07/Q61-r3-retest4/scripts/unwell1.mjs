export default async function({page,L,log,q}){
  const id='QA-PC-004';
  await page.getByRole('tab',{name:'Today',exact:true}).click().catch(()=>{});
  await page.getByRole('button',{name:/^Menu/}).first().click(); await page.waitForTimeout(1000); await page.getByText('My Week',{exact:true}).first().click(); await page.waitForTimeout(3000);
  await page.getByRole('button',{name:'I cannot teach today',exact:true}).click(); await page.waitForTimeout(4000);
  log('PREVIEW: '+(await L.text(page,3500)).split('\n').filter(l=>/cannot|classes|class|cancel|message|health|Clay|Bronze/i.test(l)).join(' | ')); await page.getByText('Cancel today’s classes',{exact:true}).last().scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,id,'05-cannot-teach-preview-asks-first');
  await page.getByRole('button',{name:'Cancel today’s classes',exact:true}).click(); await page.waitForTimeout(6000);
  log('AFTER CANCEL: '+(await L.text(page,3500)).split('\n').filter(l=>/cancelled|told|notice|Send|Sent/i.test(l)).join(' | ')); await L.shot(page,id,'06-cancelled-no-family-told-yet');
  const b=page.getByRole('button',{name:'Send notice to Clay Juniors families'}); if(await b.count()){ await b.click(); await page.waitForTimeout(5000); log('AFTER SEND: '+(await L.text(page,3500)).split('\n').filter(l=>/Sent|Could not|Clay|Bronze/i.test(l)).join(' | ')); await L.shot(page,id,'07-notice-sent-clay'); }
}
