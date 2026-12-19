import os from 'node:os';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.big.page; const cdp=await S.big.ctx.newCDPSession(page);
 const net=q.get('net')||'none'; await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions',net==='3g'?{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8}:{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 const what=q.get('what')||'makeup'; log('load avg before '+os.loadavg()[0].toFixed(2)+' net='+net);
 // navigate to batches list
 await page.getByRole('tab',{name:'Students',exact:true}).click(); await page.waitForTimeout(1000); const bk=page.getByRole('button',{name:'Back to batches'}); if(await bk.count()) await bk.click(); const bb=page.getByRole('button',{name:'Batches',exact:true}); if(await bb.count()) await bb.click(); await page.waitForTimeout(1500);
 const t0=Date.now(); await page.getByRole('button',{name:'Open batch Q44 Big Batch 02',exact:true}).click();
 await page.getByText('Make-up classes',{exact:true}).first().waitFor({timeout:90000}); await page.waitForFunction(()=>!/Loading…/.test(document.body.innerText),null,{timeout:90000}).catch(()=>{}); const tOpen=Date.now()-t0; log('batch screen (make-up, repeat, venue, teaching path cards) usable in '+tOpen+' ms');
 const tx=await L.text(page,20000); const i=tx.indexOf('Make-up classes'); log('makeup seg: '+tx.slice(i,i+260).split('\n').join(' | '));
 if(what==='makeup'){ const d=page.getByPlaceholder('e.g. 2026-12-12'); await d.scrollIntoViewIfNeeded(); await d.fill('2026-12-19'); await page.getByPlaceholder('e.g. 16:00').fill('16:00'); await page.getByPlaceholder('Class size').fill('8'); await page.getByPlaceholder('Places already taken').fill('0');
  const t1=Date.now(); await page.getByRole('button',{name:'Add make-up class'}).click(); await page.getByText('Make-up class added.').waitFor({timeout:30000}); log('Add make-up class confirmed in '+(Date.now()-t1)+' ms (Batch 02 only)'); await page.getByText('Make-up class added.').scrollIntoViewIfNeeded(); await H.shots(page,['makeup-classes-Q7-002'],'01-big-batch02-makeup-added'); }
 log('load avg after '+os.loadavg()[0].toFixed(2)); const rs=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/supabase/.test(e.name)).slice(-14).map(e=>e.name.replace(/^.*v1\//,'').slice(0,60)+' '+Math.round(e.duration)+'ms')); log(rs.join(' ; '));
}
