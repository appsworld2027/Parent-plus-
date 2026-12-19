export default async function({S,L,log}){
  const T=await import('./ll.mjs?v='+Date.now()); const A=S.coach.page,B=S.coachB.page; const P='provider-listing-publish-';
  await T.toListing(A); await B.reload({waitUntil:'domcontentloaded'}).catch(()=>{}); await T.reload(B); await T.toListing(B);
  await A.getByLabel('Price note',{exact:true}).fill('q59 tab A price'); await B.getByLabel('Price note',{exact:true}).fill('q59 tab B price');
  await T.saveBtn(A).click(); await T.idle(A); await T.saveBtn(B).click(); await T.idle(B);
  const tb=await B.locator('body').innerText(); await T.reload(A); await T.toListing(A); await A.waitForTimeout(1500); log('after both saved: server price='+await A.getByLabel('Price note',{exact:true}).inputValue()+' | B toast: '+(tb.match(/Changes saved\.|Draft saved\.|not saved[^\n]*|changed[^\n]*/)||['none'])[0]+' | warned about conflict='+/another|changed elsewhere|newer/i.test(tb)); await L.shot(B,P+'X-045','01-two-tabs-last-write-wins');
  // keyboard-only listing edit and save
  await A.getByLabel('Price note',{exact:true}).focus(); await A.keyboard.press('Control+A'); await A.keyboard.type('q59 keyboard price'); await A.keyboard.press('Tab'); const f=await A.evaluate(()=>(document.activeElement.getAttribute('aria-label')||document.activeElement.innerText||'').slice(0,20)); await A.keyboard.press('Enter'); await T.idle(A); log('keyboard: focus after Tab='+f+' ; price now='+await A.getByLabel('Price note',{exact:true}).inputValue()); await L.shot(A,P+'X-052','02-keyboard-save');
  await T.setAll(A); await T.save(A);
}
