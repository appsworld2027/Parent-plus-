export default async function({getPage,L,log}){ const pp=await getPage('parentb'); await pp.getByRole('tab',{name:'Parent Home',exact:true}).click().catch(()=>{});
 await pp.getByRole('button',{name:'Refresh',exact:true}).first().click().catch(()=>{}); await pp.waitForTimeout(3000);
 const prep=pp.getByRole('button',{name:/Prepare private class media 1/}).first(); await prep.scrollIntoViewIfNeeded(); await prep.click(); await pp.waitForTimeout(3500);
 const a=pp.locator('a[href*="/storage/v1/object/sign/"]').first(); const href=await a.getAttribute('href'); const t0=Date.now(); await L.shot(pp,'core-class-media-X-019','01-parent-preview-link');
 const get=async(u,h={})=>{ const r=await fetch(u,{headers:h}); return r.status+' '+(r.headers.get('content-type')||'')+' '+(await r.arrayBuffer()).byteLength+'b'; };
 const tokenless=href.replace(/\?.*/,''); log('signed link, no auth header, +'+Math.round((Date.now()-t0)/1000)+'s: '+await get(href));
 log('same path without token: '+await get(tokenless)); log('public path: '+await get(tokenless.replace('/object/sign/','/object/public/')));
 log('authenticated path no session: '+await get(tokenless.replace('/object/sign/','/object/authenticated/')));
 await new Promise(r=>setTimeout(r,80000)); log('signed link after '+Math.round((Date.now()-t0)/1000)+'s: '+await get(href)); }
