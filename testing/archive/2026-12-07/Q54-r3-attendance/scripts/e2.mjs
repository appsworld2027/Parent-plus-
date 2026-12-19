export default async function({getPage,L,log}){ const page=await getPage('coach'); const R=(n,m)=>page.getByRole('radio',{name:`${n}: ${m}`,exact:true});
 await R('Kiara Test','present').click(); await page.waitForTimeout(500);
 const T=async()=>(await L.text(page,2500));
 let t=await T(); log('after change: '+t.split('\n').filter(l=>/Correct|saved marks|will be corrected|Reason|Give a reason/.test(l)).join(' / '));
 const ta=page.getByLabel('Reason for the correction',{exact:true});
 const btn=page.getByRole('button',{name:/Save correction with reason/});
 log('save btn disabled with empty reason: '+await btn.isDisabled());
 await ta.fill('ab'); t=await T(); log('2 chars: '+t.split('\n').filter(l=>/Give a reason/.test(l)).join('/')+' disabled='+await btn.isDisabled()); await L.shot(page,'E2','01-short-reason');
 await ta.fill('x'.repeat(300)); log('300 chars disabled='+await btn.isDisabled()); await ta.fill('x'.repeat(305)); log('305 typed len='+(await ta.inputValue()).length);
 await ta.fill('Parent called, child was here'); await L.shot(page,'E2','02-reason-ok'); await btn.click(); await page.waitForTimeout(4500);
 t=await T(); log('after correction: '+t.split('\n').filter(l=>/Correction|corrected|saved|Present:/.test(l)).slice(0,4).join(' / ')); await L.shot(page,'E2','03-corrected');
 await page.getByRole('button',{name:'View attendance history'}).click(); await page.waitForTimeout(2500); await page.getByText('View attendance history').scrollIntoViewIfNeeded().catch(()=>{});
 t=await T(); const i=t.indexOf('Hide attendance history'); log('history: '+t.slice(i,i+600).replace(/\n+/g,' | ')); await page.getByRole('button',{name:'Hide attendance history'}).scrollIntoViewIfNeeded(); await L.shot(page,'E2','04-history'); }
