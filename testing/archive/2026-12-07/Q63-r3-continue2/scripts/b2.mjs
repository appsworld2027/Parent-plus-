import os from 'node:os';
export default async function({S,L,log,q}){ const H=await import('./h.mjs?'+Date.now()); const page=S.big.page;
 log('load avg before '+os.loadavg()[0].toFixed(2));
 await page.getByRole('button',{name:'Repeat a class weekly'}).click(); await page.waitForTimeout(800);
 const f=async(l,v)=>page.getByLabel(l,{exact:true}).fill(v);
 log('controls: '+JSON.stringify((await H.controls(page)).filter(x=>/Mon|Tue|Start|End|Starting|Generate|Preview|Room/.test(x))));
 await f('Starting from','2027-01-04'); await f('Generate up to','2027-01-04');
 const mon=page.getByRole('button',{name:'Monday',exact:true}); const tue=page.getByRole('button',{name:'Tuesday',exact:true}); log('Mon pressed '+await mon.getAttribute('aria-pressed')+' Tue '+await tue.getAttribute('aria-pressed'));
 if(await mon.getAttribute('aria-pressed')!=='true') await mon.click();
 let t=Date.now(); await page.getByRole('button',{name:'Preview dates'}).click(); await page.getByText(/will be created|No classes to create/).first().waitFor({timeout:30000}); log('preview ready in '+(Date.now()-t)+' ms');
 log((await L.lines(page,/will be created|No classes|Skipped|^Create/,30000)).join(' | '));
 t=Date.now(); await page.getByRole('button',{name:/^Create 1 class/}).click(); await page.getByText(/class created in|classes created in/).first().waitFor({timeout:30000}); log('create confirmed in '+(Date.now()-t)+' ms');
 await page.getByText(/class created in|classes created in/).first().scrollIntoViewIfNeeded(); await H.shots(page,['repeating-classes-Q7-004'],'01-big-batch02-create');
 log('load avg after '+os.loadavg()[0].toFixed(2));
}
