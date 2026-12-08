import * as A from './api.mjs?v=1';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page; const tc=S.tok.coach; const B='1ffd1153-87b9-43e2-a25d-ad74d56cd732'; const SES='85e75061-b9ed-4787-80ce-6c54926b88a1';
 log('clear override: '+await A.call(page,tc,'set_class_instructor',{target_session:SES,instructor_name:''})); log('stored: '+(await A.get(page,tc,'class_sessions?select=instructor&id=eq.'+SES)).slice(0,80));
 const st=(n)=>[{name:n,when:'',acts:['x'],signs:['y']}];
 log('parallel publish: '+(await Promise.all([A.call(page,tc,'publish_teaching_path',{target_batch:B,new_stages:st('Parallel one')}),A.call(page,tc,'publish_teaching_path',{target_batch:B,new_stages:st('Parallel two')})])).join(' || '));
 const r=await A.call(page,tc,'get_coach_teaching_path',{target_batch:B}); log('versions now: '+(r.match(/"version":(\d+)/g)||[]).join(','));
 // console + widths on teaching path card
 const con=[]; page.on('console',m=>{ if(['error','warning'].includes(m.type())) con.push(m.type()+': '+m.text().slice(0,160)); });
 await page.route('**/rest/v1/rpc/publish_teaching_path',r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"boom secret-ish"}'}));
 await H.openBatch(page,'Sunrise Under-10'); await page.waitForTimeout(3000);
 for(const [w,h] of [[320,568],[390,844],[768,1024],[1440,900],[844,390]]){ await page.setViewportSize({width:w,height:h}); await page.waitForTimeout(700); const o=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth})); log(`width ${w}x${h}: scrollWidth ${o.sw} innerWidth ${o.iw}`); await page.getByText('Teaching path',{exact:true}).first().scrollIntoViewIfNeeded().catch(()=>{}); if(w===320||w===1440) await H.shots(page,['teaching-path-X-025'],`01-${w}x${h}`); }
 await page.setViewportSize({width:390,height:844});
 const cont=page.getByRole('button',{name:'Continue editing draft'}); const desc=page.getByRole('button',{name:/Describe changes to how you teach|Describe how you teach/}).first();
 log('state buttons: continue='+await cont.count()+' describe='+await desc.count());
 await page.unroute('**/rest/v1/rpc/publish_teaching_path'); log('console errors/warnings: '+con.length+' '+con.slice(0,4).join(' ; '));
}
