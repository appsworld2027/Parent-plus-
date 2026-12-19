export default async function({page,L,log,accts,newCtx}){
  const T=await import('./pl.mjs?v='+Date.now()); const LL=await import('./ll.mjs?v='+Date.now()); const P='provider-profile-verification-'; await LL.reload(page); await T.toProfile(page); const body=async(p)=>p.locator('body').innerText();
  await page.getByRole('button',{name:'Submit for review',exact:true}).click(); await page.waitForTimeout(500); for(let i=0;i<40;i++){ if(!await page.locator('[role=button][aria-disabled=true]').count()) break; await page.waitForTimeout(500);} await page.waitForTimeout(1500);
  let t=await body(page); log('after submit: status='+await T.status(page)+' | '+(t.match(/To submit:[^\n]*|Submitted[^\n]*/)||['-'])[0]); await L.shot(page,P+'X-033','01-submitted-pending'); 
  await LL.reload(page); await T.toProfile(page); await page.waitForTimeout(1500); log('after reload: status='+await T.status(page)+' fields editable='+(await page.getByRole('button',{name:'Save profile',exact:true}).count()));
  // second device
  const a=accts.coach2; const o=await newCtx({size:[390,844]}); o.page.setDefaultTimeout(30000); await L.signInPw(o.page,a.email,a.pw,'coach'); await T.toProfile(o.page); await o.page.waitForTimeout(2000); log('second device: status='+await T.status(o.page)+' name='+await o.page.getByLabel('Full name',{exact:true}).inputValue()); await L.shot(o.page,P+'X-033','02-second-device-pending');
  // keyboard: tab order on profile
  const order=[]; await o.page.locator('body').click({position:{x:5,y:5}}).catch(()=>{}); for(let i=0;i<14;i++){ await o.page.keyboard.press('Tab'); order.push(await o.page.evaluate(()=>{const e=document.activeElement; return (e.getAttribute('aria-label')||e.innerText||e.tagName).slice(0,25)+(getComputedStyle(e).outlineStyle!=='none'?'[outline]':'');})); } log('tab order: '+order.join(' > '));
  await L.shot(o.page,P+'X-043','01-keyboard-focus'); await o.browser.close();
}
