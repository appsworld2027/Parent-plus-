export default async function({getPage,L,log}){ const page=await getPage('coach2'); const seen=[];
 page.on('request',r=>{ if(/rest\/v1\/(attendance|class_sessions)/.test(r.url())) seen.push(r.method()+' '+r.url().replace(/^.*v1\//,'').slice(0,90)); });
 await page.route(/rest\/v1\/attendance\?/,r=>r.fulfill({status:500,contentType:'application/json',body:'{"message":"fault injected by QA"}'}));
 await page.getByRole('tab',{name:'Schedule',exact:true}).click(); await page.waitForTimeout(1200); await page.getByRole('tab',{name:'Today',exact:true}).click(); await page.waitForTimeout(6000);
 log('requests: '+seen.join(' | ')); const b=(await L.btns(page)).filter(x=>/Attendance|Fees|Children/.test(x)); log('tiles: '+JSON.stringify(b)); log((await L.text(page,3000)).split('\n').filter(l=>/Not available|could not|This is not zero/i.test(l)).join(' / '));
 await page.evaluate(()=>window.scrollTo(0,0)); await L.shot(page,'attendance-tile-safety-badges-SC-003','03-attendance-500'); await page.unroute(/rest\/v1\/attendance\?/); }
