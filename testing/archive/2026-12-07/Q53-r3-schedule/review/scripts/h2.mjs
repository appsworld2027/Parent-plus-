export default async function({S,L,log}){ const H=await import('./h.mjs?'+Date.now()); const page=S.coach.page;
 // 320 layout on Wed 9 Dec? use 8 Dec: Saturday U12 card scheduled
 await page.setViewportSize({width:320,height:568}); await H.day(page,'Tue, 8 Dec');
 const w=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}));
 const clip=await page.locator('button').evaluateAll(es=>es.filter(e=>e.offsetParent&&/Attendance for|Remind families|Edit class/.test(e.getAttribute('aria-label')||e.innerText)).map(e=>{const r=e.getBoundingClientRect();return [(e.innerText||'').trim().slice(0,45),Math.round(r.left),Math.round(r.right),e.scrollWidth>e.clientWidth]}));
 log(JSON.stringify(w)+' '+JSON.stringify(clip));
 await page.locator('text=Saturday U12').last().scrollIntoViewIfNeeded().catch(()=>{});
 await H.shots(page,['class-reminders-X-023','cancel-reason-X-025'],'R01-320');
 await page.setViewportSize({width:390,height:844});
}
