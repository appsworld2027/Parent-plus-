import {openAtt} from './hh.mjs';
export default async function({page,ctx,L,log}){
  const P='coach-plus-class-share-'; await openAtt(page,L);
  const kit=page.getByTestId('class-close-kit'); await kit.scrollIntoViewIfNeeded();
  const chips=await kit.getByRole('button').evaluateAll(els=>els.map(e=>(e.getAttribute('aria-label')||e.innerText)+'|pressed='+e.getAttribute('aria-pressed')));
  log('buttons: '+chips.join(' ; ').slice(0,600));
  const box=page.getByLabel('Class update text',{exact:true}); await box.fill('Bring an apron next class.');
  const prev=page.getByRole('button',{name:'Preview update',exact:true}); await prev.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  log('Enter on Preview -> preview shown='+await page.getByTestId('update-preview').count());
  const dr=page.getByRole('button',{name:'Draft update'}); await dr.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(600); log('Enter on Draft -> text len='+(await box.inputValue()).length);
  await page.getByTestId('update-preview').scrollIntoViewIfNeeded().catch(()=>{}); await L.shot(page,P+'X-022','keyboard-enter-preview'); await L.shot(page,P+'SC-031','enter-activation');
  const roles=await page.evaluate(()=>[...document.querySelectorAll('[role=alert],[role=status]')].map(e=>e.getAttribute('role')+':'+e.innerText.slice(0,50))); log('live regions: '+roles.join(' | '));
  const ses=await ctx.newCDPSession(page); await ses.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-contrast',value:'more'}]});
  await page.setViewportSize({width:195,height:422}); await page.waitForTimeout(700); await kit.scrollIntoViewIfNeeded(); log('forced-colors 200%: scrollW='+await page.evaluate(()=>document.documentElement.scrollWidth)); await L.shot(page,P+'SC-034','forced-colors-200pct');
  await ses.send('Emulation.setEmulatedMedia',{features:[]}); await page.setViewportSize({width:390,height:844});
}
